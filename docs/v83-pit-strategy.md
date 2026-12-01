# v83: player pit-service choices

New Pit Strategy section in race setup and Settings (including pause). Full service remains default. Custom service selects no fuel / at least 50% / at least 75% / full / finish plus 0.3-lap reserve, optional four-tire change and optional repairs. Preferences persist locally. Estimate uses current conditions or selected track/laps before the race; excludes transit and shows pending penalties separately.

Choices freeze on arrival at the stall. Fuel only fills to the chosen target and never drains existing fuel. Base work lasts the maximum of two seconds, selected tire service (8 seconds), and requested fuel divided by 12.5 percentage points/second. Selected repairs add time based on body damage and health. Stop-and-go time precedes work. Unselected tires and damage are retained; P2P still reloads at completion. Existing AI full-service behavior remains.

Crew/wheel/jack/refueling animation flags follow actual selected work, including replay records. Tire temperature is not reset when tires are retained. No additional racing HUD messages.

Validation: pit83 covers selective fuel/tire/repair results, full service, estimates, penalty-first service and actual player health/completion path. systems80, pit80, rivals82 and shader77 pass, including ten-lap eight-rival fuel/traffic strategy simulation. Modified JavaScript syntax checks pass. Phone/browser playtest remains pending; online release only.
