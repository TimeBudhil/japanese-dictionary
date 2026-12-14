package baddee.japanese_dictionary_services.search.services;

import org.springframework.data.domain.Page;

import baddee.japanese_dictionary_services.search.dto.InputReport;
import baddee.japanese_dictionary_services.search.dto.SearchHit;

/** What {@link SearchService} returns: the page and the report on how the input was read. */
public record SearchResult(Page<SearchHit> page, InputReport report) {
}
