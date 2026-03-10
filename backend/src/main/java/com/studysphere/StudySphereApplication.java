package com.studysphere;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.retry.annotation.EnableRetry;

@EnableRetry
@SpringBootApplication
public class StudySphereApplication {

	public static void main(String[] args) {
		SpringApplication.run(StudySphereApplication.class, args);
	}

}