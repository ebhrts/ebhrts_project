package com.school.fee.dto;

public record AdditionalFeeUpdateResponse(
        AdditionalFeeDto fee,
        AdditionalFeePaymentDto payment
) {}
