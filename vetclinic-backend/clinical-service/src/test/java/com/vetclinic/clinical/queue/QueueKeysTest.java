package com.vetclinic.clinical.queue;

import com.vetclinic.clinical.constant.QueueType;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class QueueKeysTest {

    private static final UUID DOCTOR = UUID.fromString("019a9442-d810-7000-8000-000000000002");
    private static final UUID VISIT = UUID.fromString("019a9442-d840-7000-8000-000000000100");
    private static final LocalDate DAY = LocalDate.of(2026, 11, 21);

    @Test
    void keysFollowTheDocumentedLayout() {
        assertThat(QueueKeys.buildQueueKey(DAY, QueueType.DOCTOR, DOCTOR)).isEqualTo("queue:20261121:DOCTOR:" + DOCTOR);
        assertThat(QueueKeys.buildQueueKey(DAY, QueueType.DOCTOR, null)).isEqualTo("queue:20261121:DOCTOR:UNASSIGNED");
        assertThat(QueueKeys.buildQueueKey(DAY, QueueType.LABORATORY, null)).isEqualTo("queue:20261121:LABORATORY:ALL");
        assertThat(QueueKeys.buildQueueKey(DAY, QueueType.IMAGING, DOCTOR)).isEqualTo("queue:20261121:IMAGING:ALL");   // phòng XN / CĐHA bỏ qua doctorId
        assertThat(QueueKeys.buildSequenceKey(DAY, QueueType.IMAGING)).isEqualTo("queue:seq:20261121:IMAGING");
        assertThat(QueueKeys.buildDedupeKey("evt:DOCTOR")).isEqualTo("queue:dedupe:evt:DOCTOR");
        assertThat(QueueKeys.buildVisitKey(VISIT)).isEqualTo("queue:visit:" + VISIT);
        assertThat(QueueKeys.buildTicketKey(VISIT)).isEqualTo("ticket:" + VISIT);
        assertThat(QueueKeys.buildBusyKey(DOCTOR)).isEqualTo("queue:busy:" + DOCTOR);
        assertThat(QueueKeys.buildMetaKey(DAY)).isEqualTo("queue:meta:20261121");
    }

    @Test
    void scoreMakesPriorityBeatArrivalTimeAndKeepsFifoWithinAPriority() {
        long early = Instant.parse("2026-11-21T01:00:00Z").toEpochMilli();
        long late = Instant.parse("2026-11-21T09:00:00Z").toEpochMilli();
        assertThat(QueueKeys.calculateScore(0, early)).isEqualTo(2 * 10_000_000_000_000L + early);
        assertThat(QueueKeys.calculateScore(2, late)).isLessThan(QueueKeys.calculateScore(1, early));     // cấp cứu đến muộn vẫn trước ca có kết quả
        assertThat(QueueKeys.calculateScore(1, late)).isLessThan(QueueKeys.calculateScore(0, early));     // ca có kết quả đến muộn vẫn trước ca thường đến sớm
        assertThat(QueueKeys.calculateScore(0, early)).isLessThan(QueueKeys.calculateScore(0, late));     // cùng mức: đến trước phục vụ trước
    }

    @Test
    void scoreRejectsAnUnknownPriority() {
        assertThatThrownBy(() -> QueueKeys.calculateScore(3, 1L)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> QueueKeys.calculateScore(-1, 1L)).isInstanceOf(IllegalArgumentException.class);
    }
}
