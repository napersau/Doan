package com.vetclinic.clinical.controller;

import com.vetclinic.clinical.dto.response.DoctorStatusResponse;
import com.vetclinic.clinical.dto.response.VisitResponse;
import com.vetclinic.clinical.service.DoctorStatusService;
import com.vetclinic.clinical.service.VisitService;
import com.vetclinic.common.dto.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/clinical/doctors")
@RequiredArgsConstructor
public class DoctorController {

    private final DoctorStatusService doctorStatusService;
    private final VisitService visitService;

    /** Bảng điều phối của Lễ tân: trạng thái BUSY / AVAILABLE của từng Bác sĩ. */
    @GetMapping("/status")
    @PreAuthorize("hasAnyRole('RECEPTIONIST','ADMIN')")
    public ResponseEntity<ApiResponse<List<DoctorStatusResponse>>> getStatusBoard() {
        return ResponseEntity.ok(ApiResponse.success(doctorStatusService.getStatusBoard()));
    }

    /** Ca của Bác sĩ đang đăng nhập: chờ vào phòng, đang khám, chờ tái khám, xếp theo thứ tự hàng đợi. */
    @GetMapping("/me/visits")
    @PreAuthorize("hasRole('VETERINARIAN')")
    public ResponseEntity<ApiResponse<List<VisitResponse>>> getMyVisits() {
        return ResponseEntity.ok(ApiResponse.success(visitService.getMyVisits()));
    }
}
