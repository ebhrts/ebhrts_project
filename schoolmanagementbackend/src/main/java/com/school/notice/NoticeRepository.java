package com.school.notice;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface NoticeRepository extends JpaRepository<Notice, Long> {
    // Returns newest notices at the top
    List<Notice> findAllByOrderByIdDesc();

    // Returns newest notices matching target audiences
    List<Notice> findByTargetAudienceInOrderByIdDesc(List<String> audiences);

    // Finds the parent notice containing a specific attachment ID
    Optional<Notice> findByAttachmentsId(Long attachmentId);
}