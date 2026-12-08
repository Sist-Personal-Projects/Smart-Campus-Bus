# Product Requirements Document (PRD)

## Smart Campus Bus System

**Product type:** Responsive web application
**Primary users:** Students, staff, drivers and transport administrators
**Platform:** Desktop, tablet and mobile browsers
**Deployment model:** One website, one domain and one application
**Version:** 1.0
**Project status:** Prototype / academic project

---

## 1. Product Overview

The Smart Campus Bus System is a responsive web application that helps students and staff monitor campus buses in real time.

The system combines:

* GPS-based live bus tracking
* AI camera-based passenger movement detection
* FPGA/Digital Logic Circuit verification
* Occupancy-level monitoring
* Route and stop information
* Arrival-time estimation
* Service alerts and notifications
* An integrated administrator dashboard

Students and staff can use the website without creating an account. Administrators securely log in through the same website to manage buses, routes, stops, alerts and system information.

The administrator dashboard must not be a separate website or separate domain. It opens inside the same application through an Admin Login option. The application can switch between the public interface and administrator interface without requiring a separate deployed URL.

---

## 2. Problem Statement

Students and staff currently face several problems while using campus buses:

1. They cannot see the real-time location of a campus bus.
2. They do not know whether a bus is empty, moderately occupied or full.
3. They may miss a bus because accurate arrival information is unavailable.
4. Static bus schedules cannot represent traffic delays or route changes.
5. Manual passenger monitoring is inefficient and may produce incorrect information.
6. Transport administrators do not have one centralized system to monitor buses.
7. Sudden bus delays, breakdowns and route changes are not communicated effectively.
8. Existing tracking systems often provide location alone without passenger occupancy verification.

---

## 3. Product Vision

To create a reliable and easy-to-use campus transportation platform that allows students and staff to make better travel decisions using live bus location, estimated arrival time and verified occupancy information.

---

## 4. Objectives

* Display the live location of campus buses.
* Show occupancy as a simple status rather than emphasizing an exact passenger count.
* Help users find nearby stops and active routes.
* Estimate when the selected bus will reach upcoming stops.
* Notify users about delays, breakdowns and route changes.
* Use AI to detect passengers entering and leaving the bus.
* Use FPGA-based digital logic to verify AI-generated passenger events.
* Provide administrators with a centralized management interface.
* Support desktop, tablet and mobile screens.
* Allow future integration with real buses without redesigning the frontend.

---

## 5. Target Users

### 5.1 Students

Students need to:
* Find their campus bus.
* View its current position.
* Check its occupancy level.
* View the nearest stop.
* Know the estimated arrival time.
* Receive delay or route-change alerts.

### 5.2 Faculty and Staff

Faculty and staff require the same tracking functionality as students, especially for planning their arrival and departure.

### 5.3 Transport Administrator

The administrator needs to:
* Add and manage buses.
* Create routes and stops.
* Assign buses to routes.
* Monitor all active buses.
* Review occupancy information.
* Publish service alerts.
* Inspect AI and FPGA verification status.
* Review system activity and historical data.

### 5.4 Driver

The driver may optionally use a simplified mobile interface to:
* Start or end a trip.
* Select the assigned route.
* Report delays, breakdowns or emergencies.
* View the next stop.

Driver functionality can be included in a later phase.

---

## 6. Product Scope

### 6.1 Included in Version 1

* Public homepage
* Bus search
* Live bus tracking
* Route and stop visualization
* Occupancy status
* Estimated arrival time
* Bus status
* Service alerts
* Nearby-stop identification
* Mobile-responsive design
* Dark and light themes
* Integrated administrator login
* Administrator dashboard
* Bus, route and stop management
* GPS simulator
* Occupancy simulator
* AI–FPGA verification status
* Feedback submission
* Backend APIs
* WebSocket-based live updates

### 6.2 Not Included in Version 1

* Online ticket booking
* Online payment
* Public user registration
* Multilanguage translation
* Facial recognition
* Passenger identity storage
* Exact crowd-density guarantees
* Integration with public transport services
* Native Android or iOS applications
* Driver attendance or salary management

---

## 7. Core Product Principles

### 7.1 No Login for Public Users
Students and staff must be able to search and track buses without creating an account.

### 7.2 Privacy First
The AI camera must detect passenger movement only. It must not perform facial recognition or store passenger identities.

### 7.3 Simple Occupancy Information
The public interface should primarily show understandable occupancy categories:
* Low occupancy
* Moderate occupancy
* High occupancy
* Full

### 7.4 One Integrated Application
Public features and administrator features must exist inside the same application.

### 7.5 Mobile-First Responsive Design
Every important feature must work on phones, tablets and computers.
