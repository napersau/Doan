package com.vetclinic.clinical.dto.request;

import com.vetclinic.clinical.constant.VisitStatus;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Bộ lọc danh sách đợt khám ({@code GET /api/v1/clinical/pet-visits}); mọi trường tùy chọn.
 * {@code date} là một ngày tiếp đón (ưu tiên hơn khoảng {@code fromDate..toDate}); ngày theo giờ phòng khám.
 * {@code keyword} khớp mã ca, tên / mã thú cưng hoặc SĐT chủ nuôi (bản chụp trên hồ sơ thú cưng).
 */
public record VisitSearchCriteria(
        VisitStatus status,
        LocalDate date,
        LocalDate fromDate,
        LocalDate toDate,
        UUID doctorId,
        UUID receptionistId,
        UUID petId,
        String keyword
) {
}
