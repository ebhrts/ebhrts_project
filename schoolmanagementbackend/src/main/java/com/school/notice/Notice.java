package com.school.notice;

import jakarta.persistence.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "notices")
public class Notice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Notice title is required")
    @Size(min = 3, max = 150, message = "Title must be between 3 and 150 characters")
    @Column(nullable = false, length = 150)
    private String title;

    @NotBlank(message = "Notice content is required")
    @Size(min = 10, max = 5000, message = "Content must be between 10 and 5000 characters")
    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @NotBlank(message = "Category is required")
    @Column(nullable = false, length = 40)
    private String category; // EVENT, ACADEMIC, EXAM, HOLIDAY, SPORTS, FEES, GENERAL

    @Size(max = 255, message = "Venue cannot exceed 255 characters")
    @Column(nullable = true, length = 255)
    private String venue;

    @NotBlank(message = "Published date is required")
    @Column(name = "published_date", nullable = false, length = 50)
    private String publishedDate;

    @Pattern(regexp = "^(STUDENT|TEACHER|BOTH)$", message = "Target audience must be STUDENT, TEACHER, or BOTH")
    @Column(name = "target_audience", nullable = false, length = 30)
    private String targetAudience = "BOTH";

    @Column(name = "expiry_date", length = 50)
    private String expiryDate;

    @OneToMany(mappedBy = "notice", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    private List<@Valid NoticeAttachment> attachments = new ArrayList<>();

    public Notice() {}

    public Notice(String title, String content, String category, String venue, String publishedDate) {
        this.title = title;
        this.content = content;
        this.category = category;
        this.venue = venue;
        this.publishedDate = publishedDate;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getVenue() { return venue; }
    public void setVenue(String venue) { this.venue = venue; }

    public String getPublishedDate() { return publishedDate; }
    public void setPublishedDate(String publishedDate) { this.publishedDate = publishedDate; }

    public String getTargetAudience() { return targetAudience; }
    public void setTargetAudience(String targetAudience) {
        this.targetAudience = (targetAudience != null && !targetAudience.isBlank())
                ? targetAudience.trim().toUpperCase()
                : "BOTH";
    }

    public String getExpiryDate() { return expiryDate; }
    public void setExpiryDate(String expiryDate) {
        this.expiryDate = (expiryDate != null && !expiryDate.isBlank()) ? expiryDate.trim() : null;
    }

    public List<NoticeAttachment> getAttachments() { return attachments; }
    public void setAttachments(List<NoticeAttachment> attachments) {
        this.attachments.clear();
        if (attachments != null) {
            for (NoticeAttachment attachment : attachments) {
                attachment.setNotice(this);
                this.attachments.add(attachment);
            }
        }
    }
}