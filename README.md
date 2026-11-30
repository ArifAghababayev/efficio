# Vatora — Building Energy Intelligence

Vatora finds energy waste in a building's hourly meter data and turns it into a receipt with an owner and a price.

Open the site, create an account (stored only in your browser), and drop the hourly consumption Excel/CSV plus the equipment list on the **Data** page. Everything runs in the browser: no server, no AI service, and the data never leaves your computer.

**What it does**
- Recognises the columns of any Excel/CSV (date, hour, kWh, outdoor temperature, occupancy, day type)
- Learns the work calendar and the building's hourly "energy twin" (temperature × occupancy × hour)
- Detects waste episodes and classifies them: cooling efficiency, ventilation, personal heaters, heating–cooling clash, night mode, non-work days
- Generates an executive summary (PDF), waste receipts (PDF), an EIS annual report (Excel) and a findings table (Excel)
- Open-space zone simulation, offline assistant, AZ / EN / RU interface
