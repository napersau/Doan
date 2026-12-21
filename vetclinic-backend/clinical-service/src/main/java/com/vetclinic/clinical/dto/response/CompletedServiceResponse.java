package com.vetclinic.clinical.dto.response;

import java.time.Instant;
import java.util.UUID;

/** Một dịch vụ Lab / CĐHA mà kỹ thuật viên đã hoàn tất (màn hình "Ca đã thực hiện"). */
public record CompletedServiceResponse(
        UUID serviceDetailId,
        UUID visitId,
        String visitCode,
        String petName,
        String petCode,
        String speciesName,
        String serviceName,
        boolean emergency,
        Instant completedAt
) {
}
