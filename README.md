# MetroSense AI
### AI-Powered Metro Intelligence, Navigation, Crowd Management and Public Safety System

## 1. Project Overview

MetroSense AI is a proposed AI-powered platform designed to make metro travel safer, smarter, and more convenient. It will combine crowd prediction, infrastructure condition monitoring, intelligent incident reporting, destination-based exit navigation, and AI-generated safety awareness content.

The platform will help metro operators identify potential problems early while helping passengers save time, avoid congestion, navigate stations easily, and stay informed through engaging public awareness content.

## 2. Problem Statement

Metro passengers and operators face several everyday challenges:

- **Crowd congestion:** Overcrowding at platforms, ticket counters, escalators, gates, and interchange areas.
- **Infrastructure problems:** Delayed identification of water leakage, damaged flooring, malfunctioning escalators, and blocked pathways.
- **Difficult incident reporting:** Passengers may not know how to report problems or provide complete information.
- **Navigation difficulties:** Passengers unfamiliar with a station may struggle to identify which exit to choose for their destination, especially when in a hurry.
- **Limited safety awareness:** Repetitive or fear-based safety announcements may not engage passengers effectively.
- **High content production effort:** Creating regular safety videos, animations, and educational material can require significant time and resources.

## 3. Proposed Solution

MetroSense AI will provide five connected modules.

### Module 1: AI Crowd Tracking and Congestion Prediction

Using authorized CCTV feeds, passenger counts, train schedules, and historical data, the system will estimate crowd density across platforms, ticket counters, gates, escalators, and exits.

Computer vision will count passengers, while prediction models will forecast potential congestion 5–30 minutes ahead. The system will alert station staff and suggest preventive crowd-management actions.

### Module 2: Infrastructure and Safety Condition Detection

AI-powered image and video analysis will identify potential issues such as water leakage, wet floors, damaged flooring, blocked pathways, escalator abnormalities, and damaged signboards.

Detected issues will generate structured alerts with location, timestamp, visual evidence, and suggested inspection priority. Staff will verify alerts before action.

### Module 3: Intelligent Voice-Based Incident Reporting

Passengers and staff will be able to report problems using natural voice or text instead of lengthy forms.

Gemini will understand the report, identify the issue, extract available location and time information, ask only for missing details, and generate a structured incident report for the relevant department.

The system will also identify possible duplicate reports and recurring issues.

### Module 4: AI-Powered Metro Exit Navigation

Passengers will be able to enter or speak their destination, such as a hospital, shopping mall, office, railway station, or nearby landmark.

The system will identify the current metro station and recommend the most suitable exit based on:

- Walking distance to the destination.
- Available station exits and their locations.
- Road crossings and pedestrian pathways.
- Accessibility requirements, including lifts and wheelchair-friendly routes.
- Temporary exit closures and available congestion information.

For example, a passenger arriving at a station could ask, "Which exit should I take to reach Phoenix Marketcity?" The system will provide the recommended exit and simple walking directions.

This will reduce unnecessary walking, confusion, and time spent searching for directions.

### Module 5: AI-Generated Safety Awareness and Educational Content

This module will transform recurring safety problems into engaging public awareness content for digital screens inside metro trains and on station platforms.

For example:

- Platform overcrowding can generate educational videos about safe boarding and passenger movement.
- Escalator incidents can generate short animations explaining safe escalator usage.
- Train-door incidents can generate positive reminders about avoiding rushing.
- Blocked pathways can generate visual messages about keeping emergency routes clear.

Gemini will analyse verified incidents and generate awareness messages, video scripts, and storyboards. AI image and video-generation tools will create the content, which will undergo human approval before being displayed.

The focus will be on positive communication, practical safety instructions, and attractive visuals rather than fear-based messaging.

## 4. How the System Will Work

**Data Collection → AI Analysis → Prediction and Detection → Intelligent Reporting and Navigation → Recommendations → Public Awareness**

The platform will collect available CCTV data, passenger counts, train schedules, station layouts, photographs, and voice reports. AI models will analyse crowd conditions and infrastructure issues. Gemini will interpret reports, assist with destination requests, and generate safety content. The system will then provide alerts, navigation recommendations, and approved awareness material.

## 5. Technology and Tools

- **Google AI Studio and Gemini API:** Application development, natural-language understanding, voice reporting, incident summaries, navigation queries, and content generation.
- **Computer Vision:** Passenger counting, movement analysis, and infrastructure condition detection.
- **Python and OpenCV:** Video processing.
- **YOLO or similar models:** People and object detection.
- **Machine Learning Forecasting:** Short-term congestion prediction.
- **Firebase:** Application backend and incident database.
- **Station Maps and Routing Data:** Exit identification and pedestrian navigation.
- **AI Video Generation Tools:** Safety animations and educational videos.
- **Web Dashboard:** Crowd alerts, incident reports, navigation information, and content management.

## 6. Expected Impact

- **Improved passenger safety:** Earlier identification of congestion and potential hazards.
- **Time savings:** Easier station navigation and better exit recommendations.
- **Reduced congestion:** Advance warnings that help staff prepare for passenger surges.
- **Faster reporting:** Voice-based incident reporting with fewer manual steps.
- **Better maintenance management:** Structured alerts and identification of recurring infrastructure problems.
- **Improved safety awareness:** Engaging, relevant educational content on public screens.
- **Reduced production effort:** AI-assisted creation of regular awareness videos and illustrations.
- **Better passenger experience:** More convenient, informed, and comfortable metro journeys.

## 7. Innovation and Differentiation

MetroSense AI will connect five functions that are often handled separately: crowd prediction, infrastructure monitoring, incident reporting, destination-based exit navigation, and public safety awareness.

Its central innovation is turning real-world metro information into useful preventive actions and passenger-focused services, rather than simply displaying data or responding after problems occur.

## 8. Scalability and Future Scope

The initial prototype will demonstrate these functions using sample station layouts, simulated crowd data, uploaded images, and example voice reports.

Future development could integrate authorized metro CCTV feeds, live passenger-counting systems, train schedules, station navigation maps, maintenance databases, and digital signage networks.

The platform could initially be tested at selected Pune Metro stations and later adapted for other metro networks.

## 9. Expected Outcome

MetroSense AI aims to create a connected metro intelligence platform that helps operators anticipate problems, manage congestion, identify safety concerns, and improve operations while helping passengers navigate stations, report incidents, and receive useful safety information.

**Vision: Moving from reactive metro operations to predictive, preventive, and passenger-focused intelligent mobility.**
