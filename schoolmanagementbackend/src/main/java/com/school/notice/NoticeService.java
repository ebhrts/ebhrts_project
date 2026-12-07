package com.school.notice;

import com.school.common.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class NoticeService {

    private final NoticeRepository noticeRepository;

    public NoticeService(NoticeRepository noticeRepository) {
        this.noticeRepository = noticeRepository;
    }

    public List<Notice> getAllNotices() {
        return noticeRepository.findAllByOrderByIdDesc();
    }

    public List<Notice> getNoticesForRole(String role) {
        if (role == null) {
            return noticeRepository.findByTargetAudienceInOrderByIdDesc(List.of("BOTH"));
        }
        String normalized = role.replace("ROLE_", "").trim().toUpperCase();
        if ("ADMIN".equals(normalized)) {
            return noticeRepository.findAllByOrderByIdDesc();
        }
        if ("TEACHER".equals(normalized)) {
            return noticeRepository.findByTargetAudienceInOrderByIdDesc(List.of("TEACHER", "BOTH"));
        }
        if ("STUDENT".equals(normalized)) {
            return noticeRepository.findByTargetAudienceInOrderByIdDesc(List.of("STUDENT", "BOTH"));
        }
        return noticeRepository.findByTargetAudienceInOrderByIdDesc(List.of("BOTH"));
    }

    public Optional<Notice> getNoticeById(Long id) {
        return noticeRepository.findById(id);
    }

    @Transactional
    public Notice createNotice(Notice notice) {
        notice.setTargetAudience(notice.getTargetAudience());
        if (notice.getAttachments() != null) {
            for (NoticeAttachment attachment : notice.getAttachments()) {
                attachment.setId(null);
                attachment.setNotice(notice);
            }
        }
        return noticeRepository.save(notice);
    }

    @Transactional
    public Optional<Notice> updateNotice(Long id, Notice updated) {
        return noticeRepository.findById(id).map(existing -> {
            existing.setTitle(updated.getTitle());
            existing.setContent(updated.getContent());
            existing.setCategory(updated.getCategory());
            existing.setVenue(updated.getVenue());
            existing.setPublishedDate(updated.getPublishedDate());
            existing.setTargetAudience(updated.getTargetAudience());

            existing.getAttachments().clear();
            if (updated.getAttachments() != null) {
                for (NoticeAttachment att : updated.getAttachments()) {
                    existing.getAttachments().add(
                        new NoticeAttachment(att.getFileName(), att.getFileUrl(), att.getFileSize(), existing)
                    );
                }
            }
            return noticeRepository.save(existing);
        });
    }

    @Transactional
    public void deleteNotice(Long id) {
        if (!noticeRepository.existsById(id)) {
            throw new ResourceNotFoundException("Notice not found with id: " + id);
        }
        noticeRepository.deleteById(id);
    }

    public List<NoticeAttachment> getAttachmentsByNoticeId(Long noticeId) {
        return noticeRepository.findById(noticeId)
                .map(Notice::getAttachments)
                .orElse(List.of());
    }

    @Transactional
    public Optional<NoticeAttachment> addAttachmentToNotice(Long noticeId, NoticeAttachment attachment) {
        return noticeRepository.findById(noticeId).map(notice -> {
            attachment.setId(null);
            attachment.setNotice(notice);
            notice.getAttachments().add(attachment);
            Notice saved = noticeRepository.save(notice);
            List<NoticeAttachment> list = saved.getAttachments();
            return list.get(list.size() - 1);
        });
    }

    @Transactional
    public void deleteAttachment(Long attachmentId) {
        Notice notice = noticeRepository.findByAttachmentsId(attachmentId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Notice attachment not found with id: " + attachmentId));
        notice.getAttachments().removeIf(att -> att.getId().equals(attachmentId));
        noticeRepository.save(notice);
    }
}