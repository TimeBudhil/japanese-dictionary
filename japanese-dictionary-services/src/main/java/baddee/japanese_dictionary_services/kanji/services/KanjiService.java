package baddee.japanese_dictionary_services.kanji.services;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import baddee.japanese_dictionary_services.kanji.KanjiApi;
import baddee.japanese_dictionary_services.kanji.KanjiCandidate;
import baddee.japanese_dictionary_services.kanji.KanjiDetail;
import baddee.japanese_dictionary_services.kanji.KanjiFilters;
import baddee.japanese_dictionary_services.kanji.KanjiSummary;
import baddee.japanese_dictionary_services.kanji.RadicalGroup;
import baddee.japanese_dictionary_services.kanji.UnknownRadicalException;
import baddee.japanese_dictionary_services.kanji.models.Kanji;
import baddee.japanese_dictionary_services.kanji.models.Radical;
import baddee.japanese_dictionary_services.kanji.repository.KanjiRepository;
import baddee.japanese_dictionary_services.kanji.repository.RadicalCount;
import baddee.japanese_dictionary_services.kanji.repository.TextMatch;
import baddee.japanese_dictionary_services.normalization.NormalizationApi;

/**
 * Implements {@link KanjiApi} from Postgres only. Unlike vocabulary there is no Elasticsearch
 * call to keep outside the transaction, so the whole service is one read-only transaction per
 * call, and the lazy radicals load inside it ({@code open-in-view=false}).
 */
@Service
@Transactional(readOnly = true)
public class KanjiService implements KanjiApi {

	/**
	 * Stands in for an empty list: {@code in ()} is invalid SQL and no kanji or reading is this.
	 * U+FFFF, not U+0000: Postgres rejects a null byte in UTF-8 text.
	 */
	private static final List<String> NO_MATCH = List.of("￿");

	private final KanjiRepository repository;
	private final NormalizationApi normalization;

	public KanjiService(KanjiRepository repository, NormalizationApi normalization) {
		this.repository = repository;
		this.normalization = normalization;
	}

	@Override
	public Optional<KanjiDetail> findByCharacter(String character) {
		return repository.findByCharacter(character).map(KanjiService::toDetail);
	}

	@Override
	public List<KanjiDetail> findAllByCharacter(Collection<String> characters) {
		Set<String> distinct = new LinkedHashSet<>(characters);
		if (distinct.isEmpty()) {
			return List.of();
		}
		Map<String, Kanji> byCharacter = repository.findByCharacterIn(distinct).stream()
				.collect(Collectors.toMap(Kanji::getCharacter, Function.identity()));
		return distinct.stream().map(byCharacter::get).filter(Objects::nonNull).map(KanjiService::toDetail).toList();
	}

	@Override
	public List<KanjiSummary> findInText(String text) {
		if (text == null || text.isEmpty()) {
			return List.of();
		}
		// Code points, not chars: some kanji (e.g. 𠮟) are outside the BMP.
		Set<String> characters = text.codePoints()
				.mapToObj(Character::toString)
				.collect(Collectors.toCollection(LinkedHashSet::new));
		Map<String, Kanji> byCharacter = repository.findActiveByCharacterIn(characters).stream()
				.collect(Collectors.toMap(Kanji::getCharacter, Function.identity()));
		return characters.stream()
				.map(byCharacter::get)
				.filter(Objects::nonNull)
				.map(KanjiService::toSummary)
				.toList();
	}

	@Override
	public Page<KanjiSummary> findByRadicals(Collection<String> radicals, KanjiFilters filters, Pageable pageable) {
		// Page number and size only: the query's own order is the contract (D84).
		Pageable page = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize());
		Set<String> distinct = new LinkedHashSet<>(radicals);
		if (distinct.isEmpty()) {
			return Page.empty(page);
		}
		KanjiFilters f = filters == null ? KanjiFilters.NONE : filters;
		return repository.findActiveByAllRadicals(distinct, distinct.size(), f.strokeCount(), f.grade(), f.joyo(), page)
				.map(KanjiService::toSummary);
	}

	@Override
	public Page<KanjiSummary> searchText(String query, Pageable pageable) {
		Pageable page = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize());
		return matches(query, page).map(row -> row.summary());
	}

	@Override
	public List<KanjiCandidate> findCandidates(String query, int limit) {
		if (limit < 1) {
			return List.of();
		}
		return matches(query, PageRequest.of(0, limit)).stream()
				.map(row -> new KanjiCandidate(row.summary(), row.exact()))
				.toList();
	}

	private record Match(KanjiSummary summary, boolean exact) {
	}

	/** One page of text matches in tier, frequency, character order, as summaries with their tier. */
	private Page<Match> matches(String query, Pageable page) {
		if (query == null || query.isBlank()) {
			return Page.empty(page);
		}
		KanjiQueryTerms terms = KanjiQueryTerms.of(query, normalization);
		Page<TextMatch> rows = repository.searchText(
				terms.characters().isEmpty() ? NO_MATCH : terms.characters(),
				terms.meaning(), terms.meaningPrefixPattern(),
				terms.readings().isEmpty() ? NO_MATCH : terms.readings(),
				terms.readingPrefixRegex(), page);
		Map<String, Kanji> byCharacter = repository
				.findActiveByCharacterIn(rows.stream().map(TextMatch::getCharacter).toList()).stream()
				.collect(Collectors.toMap(Kanji::getCharacter, Function.identity()));
		return rows.map(row -> new Match(toSummary(byCharacter.get(row.getCharacter())), row.getTier() == 0));
	}

	@Override
	public Page<KanjiSummary> findByGrade(int grade, Pageable pageable) {
		return listPage(grade, null, false, false, pageable);
	}

	@Override
	public Page<KanjiSummary> findJoyo(Pageable pageable) {
		return listPage(null, null, true, false, pageable);
	}

	@Override
	public Page<KanjiSummary> findByOldJlpt(int level, Pageable pageable) {
		return listPage(null, level, false, false, pageable);
	}

	@Override
	public Page<KanjiSummary> findRanked(Pageable pageable) {
		return listPage(null, null, false, true, pageable);
	}

	private Page<KanjiSummary> listPage(Integer grade, Integer jlpt, boolean joyoOnly, boolean rankedOnly,
			Pageable pageable) {
		// Page number and size only: the query's own order is the contract.
		Pageable page = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize());
		return repository.findActiveForList(grade, jlpt, joyoOnly, rankedOnly, page).map(KanjiService::toSummary);
	}

	@Override
	public List<RadicalGroup> findRadicalGroups(Collection<String> selected) {
		Set<String> distinct = new LinkedHashSet<>(selected);
		List<RadicalCount> counts = repository.findAllRadicalCounts();
		if (!distinct.isEmpty()) {
			Set<String> existing = counts.stream().map(RadicalCount::character).collect(Collectors.toSet());
			distinct.stream().filter(radical -> !existing.contains(radical)).findFirst()
					.ifPresent(unknown -> {
						throw new UnknownRadicalException(unknown);
					});
		}
		// With nothing selected a radical is available when any kanji uses it; otherwise when it combines with the selection.
		Predicate<RadicalCount> available;
		if (distinct.isEmpty()) {
			available = row -> row.kanjiCount() > 0;
		} else {
			Set<String> combinable = new HashSet<>(repository.findRadicalsCombinableWith(distinct, distinct.size()));
			available = row -> combinable.contains(row.character());
		}
		// The query is ordered by stroke count, so groups come out fewest strokes first.
		Map<Integer, List<RadicalGroup.Radical>> byStrokes = new LinkedHashMap<>();
		for (RadicalCount row : counts) {
			byStrokes.computeIfAbsent(row.strokeCount(), strokes -> new ArrayList<>())
					.add(new RadicalGroup.Radical(row.character(), row.kanjiCount(),
							available.test(row)));
		}
		// Sorted here, not in SQL: the database's collation order differs between environments.
		return byStrokes.entrySet().stream()
				.map(group -> new RadicalGroup(group.getKey(), group.getValue().stream()
						.sorted(Comparator.comparingInt((RadicalGroup.Radical r) -> r.character().codePointAt(0)))
						.toList()))
				.toList();
	}

	static KanjiDetail toDetail(Kanji kanji) {
		return new KanjiDetail(
				kanji.getCharacter(),
				kanji.getCodepoint(),
				kanji.getOnyomi(),
				kanji.getKunyomi(),
				kanji.getNanori(),
				kanji.getMeanings(),
				kanji.getStrokeCount(),
				kanji.getGrade(),
				kanji.isJoyo(),
				kanji.getJlpt(),
				kanji.getFrequency(),
				kanji.getClassicalRadical(),
				kanji.getRadicals().stream().map(Radical::getCharacter).toList(),
				kanji.getStrokePaths());
	}

	static KanjiSummary toSummary(Kanji kanji) {
		return new KanjiSummary(
				kanji.getCharacter(),
				kanji.getOnyomi(),
				kanji.getKunyomi(),
				kanji.getMeanings(),
				kanji.getStrokeCount(),
				kanji.getGrade(),
				kanji.isJoyo(),
				kanji.getFrequency());
	}
}
