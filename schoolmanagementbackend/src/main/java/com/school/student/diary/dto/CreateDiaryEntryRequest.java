package com.school.student.diary.dto;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.LinkedHashSet;
import java.util.Set;

public class CreateDiaryEntryRequest {

    @NotBlank(message = "Diary entry cannot be empty.")
    @Size(max = 10000, message = "Diary entry must not exceed 10000 characters.")
    private String diaryContent;

    private final Set<String> extraFields = new LinkedHashSet<>();

    public CreateDiaryEntryRequest() {
    }

    @JsonAnySetter
    public void handleUnknownField(String key, Object value) {
        if (key != null && !key.isBlank()) {
            extraFields.add(key);
        }
    }

    public String getDiaryContent() {
        return diaryContent;
    }

    public void setDiaryContent(String diaryContent) {
        this.diaryContent = diaryContent;
    }

    public Set<String> getExtraFields() {
        return extraFields;
    }
}
