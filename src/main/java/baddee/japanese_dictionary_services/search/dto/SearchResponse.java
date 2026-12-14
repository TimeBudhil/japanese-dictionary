package baddee.japanese_dictionary_services.search.dto;

import java.util.List;

import org.springframework.data.web.PagedModel;

/** A page of ranked hits plus how the input was read (R7.1, R7.6). */
public record SearchResponse(List<SearchHit> content, PagedModel.PageMetadata page, InputReport input) {
}
