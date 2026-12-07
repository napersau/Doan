package com.vetclinic.clinical.service.impl;

import com.vetclinic.clinical.client.AuthClient;
import com.vetclinic.clinical.constant.VisitStatus;
import com.vetclinic.clinical.dto.response.MedicalHistoryEntry;
import com.vetclinic.clinical.dto.response.PrescriptionSummary;
import com.vetclinic.clinical.dto.response.UserSummaryResponse;
import com.vetclinic.clinical.dto.response.VisitResponse;
import com.vetclinic.clinical.entity.Pet;
import com.vetclinic.clinical.entity.PetVisit;
import com.vetclinic.clinical.repository.PetRepository;
import com.vetclinic.clinical.repository.PetVisitRepository;
import com.vetclinic.clinical.service.MedicalHistoryService;
import com.vetclinic.clinical.service.PrescriptionService;
import com.vetclinic.clinical.service.VisitAssembler;
import com.vetclinic.common.dto.ApiResponse;
import com.vetclinic.common.dto.PageResponse;
import com.vetclinic.common.exception.AppException;
import com.vetclinic.common.exception.ErrorCode;
import com.vetclinic.common.security.RoleCode;
import com.vetclinic.common.security.SecurityUtils;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.UUID;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Không @Transactional ở mức class: phần đọc CSDL chạy trong TransactionTemplate chỉ-đọc, còn các lời gọi OpenFeign
 * (tên bác sĩ từ auth) nằm NGOÀI transaction. Hai nguồn ngoài chỉ làm giàu: lỗi thì để null, không
 * làm hỏng bệnh án.
 */
@Slf4j
@Service
public class MedicalHistoryServiceImpl implements MedicalHistoryService {

    private static final int MAX_PAGE_SIZE = 50;

    private final PetRepository petRepository;
    private final PetVisitRepository visitRepository;
    private final VisitAssembler assembler;
    private final AuthClient authClient;
    private final PrescriptionService prescriptionService;
    private final TransactionTemplate readTx;

    public MedicalHistoryServiceImpl(PetRepository petRepository, PetVisitRepository visitRepository,
                                     VisitAssembler assembler, AuthClient authClient, PrescriptionService prescriptionService,
                                     PlatformTransactionManager transactionManager) {
        this.petRepository = petRepository;
        this.visitRepository = visitRepository;
        this.assembler = assembler;
        this.authClient = authClient;
        this.prescriptionService = prescriptionService;
        this.readTx = new TransactionTemplate(transactionManager);
        this.readTx.setReadOnly(true);
    }

    @Override
    public PageResponse<MedicalHistoryEntry> getHistory(UUID petId, int page, int size) {
        UUID actorId = SecurityUtils.getCurrentUserId();
        RoleCode role = SecurityUtils.getCurrentRole().orElseThrow(() -> new AppException(ErrorCode.UNAUTHORIZED));
        boolean owner = role == RoleCode.PET_OWNER;
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE),
                Sort.by(Sort.Direction.DESC, "checkedInAt").and(Sort.by(Sort.Direction.DESC, "id")));

        Page<VisitResponse> visits = readTx.execute(status -> {
            Pet pet = petRepository.findWithSpeciesByIdAndDeletedAtIsNull(petId).orElseThrow(() -> new AppException(ErrorCode.PET_NOT_FOUND));
            if (owner && !pet.getOwnerId().equals(actorId)) {
                throw new AppException(ErrorCode.PET_NOT_FOUND);   // không lộ sự tồn tại của hồ sơ người khác
            }
            // Chủ nuôi chỉ thấy các đợt khám đã hoàn tất, không thấy ca đang khám dở hoặc đã hủy
            Page<PetVisit> found = owner
                    ? visitRepository.findByPetIdAndStatus(petId, VisitStatus.COMPLETED, pageable)
                    : visitRepository.findByPetId(petId, pageable);
            return found.map(assembler::toDetail);
        });

        List<UUID> visitIds = visits.getContent().stream().map(VisitResponse::id).toList();
        Map<UUID, PrescriptionSummary> prescriptions = findPrescriptions(visitIds);
        // Tên Bác sĩ lấy từ bản chụp trên đợt khám (không gọi auth-service); chỉ ca cũ chưa có bản chụp mới phải tra
        Map<UUID, String> doctorNames = findDoctorNames(visits.getContent().stream()
                .filter(v -> v.doctorId() != null && v.doctorName() == null).map(VisitResponse::doctorId)
                .collect(Collectors.toSet()));

        return PageResponse.of(visits.getContent(), visits.getNumber(), visits.getSize(), visits.getTotalElements(),
                visits.getTotalPages(), visits.isLast(), v -> new MedicalHistoryEntry(v,
                        v.doctorName() != null ? v.doctorName() : v.doctorId() == null ? null : doctorNames.get(v.doctorId()), prescriptions.get(v.id())));
    }

    /** Đơn thuốc nằm cùng CSDL clinical (từ 5.2): đọc thẳng, không còn gọi billing. Lỗi thì bệnh án vẫn trả được, chỉ thiếu đơn. */
    private Map<UUID, PrescriptionSummary> findPrescriptions(List<UUID> visitIds) {
        if (visitIds.isEmpty()) {
            return Map.of();
        }
        try {
            return prescriptionService.getSummariesByVisit(visitIds);
        } catch (RuntimeException e) {
            log.warn("Không đọc được đơn thuốc của bệnh án: {}", e.getMessage());
            return Map.of();
        }
    }

    private Map<UUID, String> findDoctorNames(Set<UUID> doctorIds) {
        if (doctorIds.isEmpty()) {
            return Map.of();
        }
        try {
            ApiResponse<List<UserSummaryResponse>> response = authClient.getUsers(List.copyOf(doctorIds));
            List<UserSummaryResponse> users = response == null || response.getData() == null ? List.of() : response.getData();
            return users.stream().collect(Collectors.toMap(UserSummaryResponse::id, UserSummaryResponse::fullName, (a, b) -> a));
        } catch (RuntimeException e) {
            log.warn("Không lấy được tên bác sĩ từ auth-service: {}", e.getMessage());
            return Map.of();
        }
    }
}
