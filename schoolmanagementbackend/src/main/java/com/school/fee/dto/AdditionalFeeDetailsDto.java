package com.school.fee.dto;

import java.util.List;

public record AdditionalFeeDetailsDto(
        AdditionalFeeDto fee,
        List<AdditionalFeePaymentDto> payments
) {}
