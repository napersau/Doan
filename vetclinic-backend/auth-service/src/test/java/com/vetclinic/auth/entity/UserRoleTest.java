package com.vetclinic.auth.entity;

import com.vetclinic.common.security.RoleCode;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Bảng trung gian user_roles ánh xạ bằng entity UserRole (không dùng @ManyToMany). */
class UserRoleTest {

    private static Role role(RoleCode code) {
        return Role.builder().id((short) (code.ordinal() + 1)).code(code).name(code.name()).build();
    }

    @Test
    void addRoleCreatesOneLinkPerRoleCodeAndIgnoresDuplicates() {
        User user = User.builder().id(UUID.randomUUID()).username("bs").passwordHash("x").build();

        user.addRole(role(RoleCode.VETERINARIAN));
        user.addRole(role(RoleCode.VETERINARIAN));   // cùng mã: bỏ qua
        user.addRole(role(RoleCode.ADMIN));

        assertThat(user.getRoles()).extracting(Role::getCode).containsExactly(RoleCode.VETERINARIAN, RoleCode.ADMIN);
        UserRole link = user.getUserRoles().iterator().next();
        assertThat(link.getUser()).isSameAs(user);
        assertThat(link.getId().getUserId()).isEqualTo(user.getId());
        assertThat(link.getId().getRoleId()).isEqualTo((short) (RoleCode.VETERINARIAN.ordinal() + 1));
    }

    @Test
    void replaceRolesKeepsUnchangedLinksAndOnlyAddsOrRemovesTheDifference() {
        User user = User.builder().id(UUID.randomUUID()).username("bs").passwordHash("x").build();
        user.addRole(role(RoleCode.VETERINARIAN));
        user.addRole(role(RoleCode.RECEPTIONIST));
        UserRole vetLink = user.getUserRoles().stream().filter(l -> l.getRole().getCode() == RoleCode.VETERINARIAN).findFirst().orElseThrow();

        user.replaceRoles(List.of(role(RoleCode.VETERINARIAN), role(RoleCode.ADMIN)));

        assertThat(user.getRoles()).extracting(Role::getCode).containsExactlyInAnyOrder(RoleCode.VETERINARIAN, RoleCode.ADMIN);
        // vai trò giữ nguyên dùng lại ĐÚNG dòng cũ (không xóa rồi thêm lại): assigned_at không đổi, không vấp khóa chính (user_id, role_id)
        assertThat(user.getUserRoles()).contains(vetLink);
    }

    @Test
    void roleCollectionsAreReadOnlyFromOutside() {
        User user = User.builder().username("bs").passwordHash("x").build();
        user.addRole(role(RoleCode.ADMIN));

        assertThatThrownBy(() -> user.getRoles().clear()).isInstanceOf(UnsupportedOperationException.class);
        assertThatThrownBy(() -> user.getUserRoles().clear()).isInstanceOf(UnsupportedOperationException.class);
    }
}
