package com.school.timetable;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TimetableRepository extends JpaRepository<TimetableSlot, Long> {

    List<TimetableSlot> findByClassNameOrderByPeriodNumberAsc(String className);

    Optional<TimetableSlot> findByClassNameAndDayOfWeekAndPeriodNumber(
            String className,
            String dayOfWeek,
            Integer periodNumber
    );

    List<TimetableSlot> findByDayOfWeekAndPeriodNumber(String dayOfWeek, Integer periodNumber);

    List<TimetableSlot> findByDayOfWeek(String dayOfWeek);

    List<TimetableSlot> findByClassNameAndDayOfWeekOrderByPeriodNumberAsc(
            String className,
            String dayOfWeek
    );

    boolean existsByClassName(String className);

    void deleteByClassName(String className);
}
