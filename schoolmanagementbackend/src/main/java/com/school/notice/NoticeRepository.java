package com.school.notice;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface NoticeRepository extends JpaRepository<Notice, Long> {
    // Returns newest notices at the top
    List<Notice> findAllByOrderByIdDesc();
    Page<Notice> findAllByOrderByIdDesc(Pageable pageable);

    // Returns newest notices matching target audiences
    List<Notice> findByTargetAudienceInOrderByIdDesc(List<String> audiences);
    Page<Notice> findByTargetAudienceInOrderByIdDesc(List<String> audiences, Pageable pageable);

    // Deletes expired non-permanent notices with explicit expiry_date
    void deleteByCategoryNotInAndExpiryDateIsNotNullAndExpiryDateLessThan(
            List<String> permanentCategories, String todayDate);

    // Deletes legacy non-permanent notices without expiry_date older than 60 days
    void deleteByCategoryNotInAndExpiryDateIsNullAndPublishedDateLessThan(
            List<String> permanentCategories, String cutoffPublishedDate);

    // Finds the parent notice containing a specific attachment ID
    Optional<Notice> findByAttachmentsId(Long attachmentId);
}