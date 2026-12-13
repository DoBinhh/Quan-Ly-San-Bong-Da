package com.smartpitch.backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@EnableScheduling
@SpringBootApplication
public class SmartpitchBackendApplication {

	public static void main(String[] args) {
		SpringApplication.run(SmartpitchBackendApplication.class, args);
	}

}
