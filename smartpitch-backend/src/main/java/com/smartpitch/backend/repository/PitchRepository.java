package com.smartpitch.backend.repository;

import com.smartpitch.backend.entity.Pitch;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface PitchRepository extends JpaRepository<Pitch, Long> {

    // Khóa các bản ghi sân theo thứ tự ID tăng dần để chống đặt trùng đồng thời và tránh Deadlock
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Pitch p WHERE p.id IN :ids ORDER BY p.id ASC")
    List<Pitch> findAllByIdInForUpdate(@Param("ids") List<Long> ids);
}