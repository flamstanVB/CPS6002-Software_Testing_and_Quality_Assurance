Feature: Equipment booking workflow
  As an academic
  I want to book laboratory equipment
  So that I can use it for teaching and research without clashes

  Scenario: Academic books available equipment
    Given "academic" is logged in
    When "academic" books "EQ-003" on "2026-12-06" from "10:00" to "12:00"
    Then the booking is accepted
    And "EQ-003" has 1 active booking

  Scenario: A second academic cannot double book the same slot
    Given "academic" is logged in
    And "academic2" is logged in
    And "academic" has booked "EQ-003" on "2026-12-06" from "10:00" to "12:00"
    When "academic2" books "EQ-003" on "2026-12-06" from "11:00" to "13:00"
    Then the booking is rejected with "Equipment is already booked for this time"
    And "EQ-003" has 1 active booking

  Scenario: A cancelled slot becomes available again
    Given "academic" is logged in
    And "academic2" is logged in
    And "academic" has booked "EQ-003" on "2026-12-06" from "10:00" to "12:00"
    When "academic" cancels their latest booking
    And "academic2" books "EQ-003" on "2026-12-06" from "10:00" to "12:00"
    Then the booking is accepted

  Scenario: Equipment under maintenance cannot be booked
    Given "tech" is logged in
    And "academic" is logged in
    And "tech" sets "EQ-003" to "under_maintenance"
    When "academic" books "EQ-003" on "2026-12-06" from "10:00" to "12:00"
    Then the booking is rejected with "Equipment is under maintenance and cannot be booked"

  Scenario: An academic cannot cancel someone else's booking
    Given "academic" is logged in
    And "academic2" is logged in
    And "academic" has booked "EQ-003" on "2026-12-06" from "10:00" to "12:00"
    When "academic2" tries to cancel that booking
    Then the booking is rejected with "You can only cancel your own bookings"
    And "EQ-003" has 1 active booking