package com.school.admission;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface AdmissionRepository extends JpaRepository<Admission, Long> {
    boolean existsByIdCardNumber(String idCardNumber);

    long countByStatusIgnoreCase(String status);

    @Query("""
            SELECT a FROM Admission a
            WHERE (:search IS NULL OR :search = '' OR
                   LOWER(a.firstName) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(a.lastName) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(a.idCardNumber) LIKE LOWER(CONCAT('%', :search, '%')))
              AND (:studentClass IS NULL OR :studentClass = '' OR a.studentClass = :studentClass)
              AND (:gender IS NULL OR :gender = '' OR LOWER(a.gender) = LOWER(:gender))
              AND (:status IS NULL OR :status = '' OR LOWER(a.status) = LOWER(:status))
            """)
    Page<Admission> findFiltered(
            @Param("search") String search,
            @Param("studentClass") String studentClass,
            @Param("gender") String gender,
            @Param("status") String status,
            Pageable pageable);
}
