package com.vetclinic.clinical.repository;

import java.util.UUID;
import com.vetclinic.clinical.dto.response.CompletedServiceResponse;
import com.vetclinic.clinical.entity.VisitServiceDetailHistory;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface VisitServiceDetailHistoryRepository extends JpaRepository<VisitServiceDetailHistory, Long> {
    List<VisitServiceDetailHistory> findByVisitServiceDetailIdInOrderByIdAsc(Collection<UUID> detailIds);

    /**
     * Dịch vụ Lab / CĐHA do một người hoàn tất (dòng lịch sử action COMPLETED), mới nhất trước. {@code pattern} là mẫu LIKE chữ thường
     * (ký tự thoát '!'), khớp mã ca, tên / mã thú cưng, tên dịch vụ; "%" = không lọc.
     */
    @Query(value = """
            select new com.vetclinic.clinical.dto.response.CompletedServiceResponse(
                d.id, v.id, v.visitCode, p.name, p.petCode, sp.name, s.name, v.emergency, h.createdAt)
            from VisitServiceDetailHistory h
                join VisitServiceDetail d on d.id = h.visitServiceDetailId
                join PetVisit v on v.id = d.visitId
                join v.pet p join p.species sp
                join d.service s join s.category c
            where h.action = com.vetclinic.clinical.constant.ServiceDetailAction.COMPLETED
                and h.changedByUserId = :userId and c.queueType = :queueType
                and h.createdAt >= :from and h.createdAt < :to
                and (lower(v.visitCode) like :pattern escape '!' or lower(p.name) like :pattern escape '!'
                    or lower(p.petCode) like :pattern escape '!' or lower(s.name) like :pattern escape '!')
            order by h.id desc
            """,
            countQuery = """
            select count(h)
            from VisitServiceDetailHistory h
                join VisitServiceDetail d on d.id = h.visitServiceDetailId
                join PetVisit v on v.id = d.visitId
                join v.pet p
                join d.service s join s.category c
            where h.action = com.vetclinic.clinical.constant.ServiceDetailAction.COMPLETED
                and h.changedByUserId = :userId and c.queueType = :queueType
                and h.createdAt >= :from and h.createdAt < :to
                and (lower(v.visitCode) like :pattern escape '!' or lower(p.name) like :pattern escape '!'
                    or lower(p.petCode) like :pattern escape '!' or lower(s.name) like :pattern escape '!')
            """)
    Page<CompletedServiceResponse> findCompletedBy(@Param("userId") UUID userId, @Param("queueType") String queueType,
                                                   @Param("from") Instant from, @Param("to") Instant to,
                                                   @Param("pattern") String pattern, Pageable pageable);
}
