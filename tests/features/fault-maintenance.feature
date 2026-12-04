Feature: Return faulty equipment to service
  As a lab technician
  I want to track a reported fault through maintenance
  So that repaired equipment can return to service

  Scenario: An academic reports a fault and a technician completes the repair
    Given "academic" is logged in
    And "tech" is logged in
    And a piece of equipment is available for the repair workflow
    When the academic reports a high-severity fault for that equipment
    Then the saved fault is open and the equipment is out of service
    When the technician schedules maintenance and starts the repair
    Then the saved task is incomplete and the equipment is under maintenance
    When the technician completes the repair and resolves the fault
    Then the saved task is complete, the fault is resolved, and the equipment is available