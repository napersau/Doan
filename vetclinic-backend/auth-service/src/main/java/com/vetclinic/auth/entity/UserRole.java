package com.vetclinic.auth.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapsId;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.io.Serializable;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/**
 * Bảng trung gian {@code user_roles} (quan hệ N–N giữa {@link User} và {@link Role}) ánh xạ thành entity riêng thay cho {@code @ManyToMany}:
 * bảng có thêm cột {@code assigned_at} nên cần một entity để đọc / ghi được cột đó. Khóa chính ghép (user_id, role_id) đúng như lược đồ.
 * <p>
 * Chỉ tạo qua {@link User#addRole(Role)} / {@link User#replaceRoles(java.util.Collection)}; vòng đời đi theo {@link User}
 * ({@code cascade = ALL, orphanRemoval = true}): bỏ khỏi tập vai trò của tài khoản là xóa dòng.
 */
@Entity
@Table(name = "user_roles")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UserRole {

    @Embeddable
    @Getter
    @NoArgsConstructor
    @AllArgsConstructor
    @EqualsAndHashCode
    public static class Key implements Serializable {
        @Column(name = "user_id")
        private UUID userId;

        @Column(name = "role_id")
        private Short roleId;
    }

    @EmbeddedId
    private Key id;

    /** Tài khoản mới chưa có id lúc gán vai trò: {@code @MapsId} điền {@code user_id} khi Hibernate ghi xuống. */
    @MapsId("userId")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @MapsId("roleId")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "role_id", nullable = false)
    private Role role;

    /** Thời điểm gán vai trò; ghi một lần khi thêm dòng, không đổi về sau. */
    @CreationTimestamp
    @Column(name = "assigned_at", nullable = false, updatable = false)
    private Instant assignedAt;

    static UserRole of(User user, Role role) {
        UserRole userRole = new UserRole();
        userRole.id = new Key(user.getId(), role.getId());
        userRole.user = Objects.requireNonNull(user, "user");
        userRole.role = Objects.requireNonNull(role, "role");
        return userRole;
    }
}
