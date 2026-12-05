package com.school.timetable.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public class GenerateTimetableRequest {

    @Min(value = 1, message = "Common period 1 must be between 1 and 7")
    @Max(value = 7, message = "Common period 1 must be between 1 and 7")
    private Integer commonPeriod1 = 4;

    private String commonSubject1 = "Library";

    @Min(value = 1, message = "Common period 2 must be between 1 and 7")
    @Max(value = 7, message = "Common period 2 must be between 1 and 7")
    private Integer commonPeriod2 = 7;

    private String commonSubject2 = "Games";

    public GenerateTimetableRequest() {
    }

    public Integer getCommonPeriod1() {
        return commonPeriod1;
    }

    public void setCommonPeriod1(Integer commonPeriod1) {
        this.commonPeriod1 = commonPeriod1;
    }

    public String getCommonSubject1() {
        return commonSubject1;
    }

    public void setCommonSubject1(String commonSubject1) {
        this.commonSubject1 = commonSubject1;
    }

    public Integer getCommonPeriod2() {
        return commonPeriod2;
    }

    public void setCommonPeriod2(Integer commonPeriod2) {
        this.commonPeriod2 = commonPeriod2;
    }

    public String getCommonSubject2() {
        return commonSubject2;
    }

    public void setCommonSubject2(String commonSubject2) {
        this.commonSubject2 = commonSubject2;
    }
}
