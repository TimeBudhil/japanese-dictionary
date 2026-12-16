package baddee.japanese_dictionary_services.parsing.controller;

import jakarta.validation.constraints.NotBlank;

/** Body of {@code POST /api/v1/parse}. No length limit (D165). */
public record ParseRequest(@NotBlank String text) {
}
