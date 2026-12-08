package com.school.teacher;

import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface TeacherRepository extends JpaRepository<Teacher, Long> {
    boolean existsByEmployeeCode(String employeeCode);
    boolean existsByEmployeeCodeIgnoreCase(String employeeCode);
    boolean existsByEmployeeCodeIgnoreCaseAndIdNot(String employeeCode, Long id);
    boolean existsByEmail(String email);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);
    List<Teacher> findByActiveTrueOrderByIdAsc();
    Optional<Teacher> findByIdAndActiveTrue(Long id);
    Optional<Teacher> findByEmployeeCode(String employeeCode);
    Optional<Teacher> findFirstByClassTeacherForIgnoreCaseAndActiveTrue(String classTeacherFor);
    Optional<Teacher> findByEmployeeCodeIgnoreCase(String employeeCode);
    Optional<Teacher> findByEmailIgnoreCase(String email);
    Optional<Teacher> findByUserId(Long userId);

    @Query("""
            SELECT t FROM Teacher t
            WHERE t.active = true
              AND (:search IS NULL OR :search = '' OR
                   LOWER(t.fullName) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(t.employeeCode) LIKE LOWER(CONCAT('%', :search, '%')))
              AND (:classTeacherOnly IS NULL OR :classTeacherOnly = false OR
                   (t.classTeacherFor IS NOT NULL AND t.classTeacherFor <> ''))
            """)
    Page<Teacher> findFiltered(
            @Param("search") String search,
            @Param("classTeacherOnly") Boolean classTeacherOnly,
            Pageable pageable);
}
