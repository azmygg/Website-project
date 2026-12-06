    document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    var CURRENCY = "EGP";
    var USD_TO_EGP = 51;
    var ROUND_TRIP_FACTOR = 1.8;

    var CLASS_LABEL = { economy: "Economy", business: "Business", first: "First Class" };
    var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    var AIRLINE_FACTOR = {
        "egyptair": 1,
        "british airways": 1.2,
        "turkish airlines": 0.86,
        "lufthansa": 1.28
    };

    var STORAGE_LAST_SEARCH = "weboLastSearch";
    var STORAGE_SELECTED = "weboSelectedFlight";
    var STORAGE_BOOKINGS = "weboBookings";

    function $(selector, root) {
        return (root || document).querySelector(selector);
    }

    function $$(selector, root) {
        return Array.prototype.slice.call((root || document).querySelectorAll(selector));
    }

    function formatNumber(n) {
        return Number(n).toLocaleString("en-US");
    }

    function formatMoney(n) {
        return CURRENCY + " " + formatNumber(n);
    }

    function pad2(n) {
        return n < 10 ? "0" + n : String(n);
    }

    function titleCase(str) {
        return str.toLowerCase().replace(/(^|[\s\-])([a-z])/g, function (m, sep, ch) {
            return sep + ch.toUpperCase();
        });
    }

    function hashString(str) {
        var hash = 2166136261;
        for (var i = 0; i < str.length; i++) {
            hash ^= str.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
        }
        return hash >>> 0;
    }

    function h(tag, props) {
        var node = document.createElement(tag);
        if (props) {
            Object.keys(props).forEach(function (key) {
                if (key === "class") node.className = props[key];
                else if (key === "text") node.textContent = props[key];
                else node.setAttribute(key, props[key]);
            });
        }
        for (var i = 2; i < arguments.length; i++) {
            var child = arguments[i];
            if (child === null || child === undefined) continue;
            node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
        }
        return node;
    }

    var store = {
        get: function (key, fallback) {
            try {
                var raw = window.localStorage.getItem(key);
                return raw ? JSON.parse(raw) : fallback;
            } catch (e) {
                return fallback;
            }
        },
        set: function (key, value) {
            try {
                window.localStorage.setItem(key, JSON.stringify(value));
                return true;
            } catch (e) {
                return false;
            }
        }
    };

    var CITY_ROWS = [
        ["Cairo", "CAI", "Cairo Airport", "EG", 30.12, 31.41, 2.0, "eg"],
        ["Alexandria", "HBE", "Borg El Arab Airport", "EG", 30.92, 29.7, 2.0, "eg"],
        ["Sharm El Sheikh", "SSH", "Sharm El Sheikh Airport", "EG", 27.98, 34.39, 2.0, "eg"],
        ["Hurghada", "HRG", "Hurghada Airport", "EG", 27.18, 33.8, 2.0, "eg"],
        ["Luxor", "LXR", "Luxor Airport", "EG", 25.67, 32.71, 2.0, "eg"],
        ["Aswan", "ASW", "Aswan Airport", "EG", 23.96, 32.82, 2.0, "eg"],
        ["Marsa Alam", "RMF", "Marsa Alam Airport", "EG", 25.56, 34.58, 2.0, "eg"],
        ["Abu Simbel", "ABS", "Abu Simbel Airport", "EG", 22.37, 31.61, 2.0, "eg"],
        ["Taba", "TCP", "Taba Airport", "EG", 29.59, 34.78, 2.0, "eg"],
        ["Assiut", "ATZ", "Assiut Airport", "EG", 27.05, 31.01, 2.0, "eg"],
        ["Dubai", "DXB", "Dubai International Airport", "AE", 25.25, 55.36, 4.0, ""],
        ["Abu Dhabi", "AUH", "Zayed International Airport", "AE", 24.43, 54.65, 4.0, ""],
        ["Sharjah", "SHJ", "Sharjah Airport", "AE", 25.33, 55.52, 4.0, ""],
        ["Ras Al Khaimah", "RKT", "Ras Al Khaimah Airport", "AE", 25.61, 55.94, 4.0, ""],
        ["Doha", "DOH", "Hamad International Airport", "QA", 25.27, 51.61, 3.0, ""],
        ["Bahrain", "BAH", "Bahrain International Airport", "BH", 26.27, 50.63, 3.0, ""],
        ["Kuwait", "KWI", "Kuwait International Airport", "KW", 29.23, 47.97, 3.0, ""],
        ["Muscat", "MCT", "Muscat International Airport", "OM", 23.59, 58.28, 4.0, ""],
        ["Salalah", "SLL", "Salalah Airport", "OM", 17.04, 54.09, 4.0, ""],
        ["Riyadh", "RUH", "King Khalid Airport", "SA", 24.96, 46.7, 3.0, ""],
        ["Jeddah", "JED", "King Abdulaziz Airport", "SA", 21.68, 39.16, 3.0, ""],
        ["Medina", "MED", "Prince Mohammad Airport", "SA", 24.55, 39.7, 3.0, ""],
        ["Dammam", "DMM", "King Fahd Airport", "SA", 26.47, 49.8, 3.0, ""],
        ["Abha", "AHB", "Abha Airport", "SA", 18.24, 42.66, 3.0, ""],
        ["Tabuk", "TUU", "Tabuk Airport", "SA", 28.37, 36.62, 3.0, ""],
        ["Amman", "AMM", "Queen Alia Airport", "JO", 31.72, 35.99, 3.0, ""],
        ["Aqaba", "AQJ", "King Hussein Airport", "JO", 29.61, 35.02, 3.0, ""],
        ["Beirut", "BEY", "Rafic Hariri Airport", "LB", 33.82, 35.49, 2.0, "eu"],
        ["Baghdad", "BGW", "Baghdad Airport", "IQ", 33.26, 44.23, 3.0, ""],
        ["Erbil", "EBL", "Erbil Airport", "IQ", 36.24, 43.96, 3.0, ""],
        ["Istanbul", "IST", "Istanbul Airport", "TR", 41.26, 28.74, 3.0, ""],
        ["Ankara", "ESB", "Esenboga Airport", "TR", 40.13, 32.99, 3.0, ""],
        ["Antalya", "AYT", "Antalya Airport", "TR", 36.9, 30.8, 3.0, ""],
        ["Izmir", "ADB", "Adnan Menderes Airport", "TR", 38.29, 27.16, 3.0, ""],
        ["Bodrum", "BJV", "Milas-Bodrum Airport", "TR", 37.25, 27.66, 3.0, ""],
        ["Larnaca", "LCA", "Larnaca Airport", "CY", 34.88, 33.62, 2.0, "eu"],
        ["Paphos", "PFO", "Paphos Airport", "CY", 34.72, 32.49, 2.0, "eu"],
        ["Tunis", "TUN", "Tunis-Carthage Airport", "TN", 36.85, 10.23, 1.0, ""],
        ["Sfax", "SFA", "Sfax-Thyna Airport", "TN", 34.72, 10.69, 1.0, ""],
        ["Djerba", "DJE", "Djerba-Zarzis Airport", "TN", 33.88, 10.78, 1.0, ""],
        ["Algiers", "ALG", "Houari Boumediene Airport", "DZ", 36.69, 3.22, 1.0, ""],
        ["Casablanca", "CMN", "Mohammed V Airport", "MA", 33.37, -7.59, 1.0, ""],
        ["Marrakech", "RAK", "Menara Airport", "MA", 31.61, -8.04, 1.0, ""],
        ["Tangier", "TNG", "Ibn Battouta Airport", "MA", 35.73, -5.92, 1.0, ""],
        ["Tripoli", "TIP", "Mitiga Airport", "LY", 32.89, 13.28, 2.0, ""],
        ["Khartoum", "KRT", "Khartoum Airport", "SD", 15.59, 32.55, 2.0, ""],
        ["Addis Ababa", "ADD", "Bole International Airport", "ET", 8.98, 38.8, 3.0, ""],
        ["Nairobi", "NBO", "Jomo Kenyatta Airport", "KE", -1.32, 36.93, 3.0, ""],
        ["Mombasa", "MBA", "Moi International Airport", "KE", -4.03, 39.59, 3.0, ""],
        ["Zanzibar", "ZNZ", "Abeid Amani Karume Airport", "TZ", -6.22, 39.22, 3.0, ""],
        ["Dar es Salaam", "DAR", "Julius Nyerere Airport", "TZ", -6.88, 39.2, 3.0, ""],
        ["Kilimanjaro", "JRO", "Kilimanjaro Airport", "TZ", -3.43, 37.07, 3.0, ""],
        ["Entebbe", "EBB", "Entebbe Airport", "UG", 0.04, 32.44, 3.0, ""],
        ["Kigali", "KGL", "Kigali Airport", "RW", -1.97, 30.14, 2.0, ""],
        ["Johannesburg", "JNB", "O.R. Tambo Airport", "ZA", -26.13, 28.24, 2.0, ""],
        ["Cape Town", "CPT", "Cape Town Airport", "ZA", -33.96, 18.6, 2.0, ""],
        ["Lagos", "LOS", "Murtala Muhammed Airport", "NG", 6.58, 3.32, 1.0, ""],
        ["Accra", "ACC", "Kotoka Airport", "GH", 5.61, -0.17, 0.0, ""],
        ["Dakar", "DSS", "Blaise Diagne Airport", "SN", 14.67, -17.07, 0.0, ""],
        ["Mauritius", "MRU", "Sir Seewoosagur Ramgoolam Airport", "MU", -20.43, 57.68, 4.0, ""],
        ["Seychelles", "SEZ", "Seychelles International Airport", "SC", -4.67, 55.52, 4.0, ""],
        ["Reunion", "RUN", "Roland Garros Airport", "RE", -20.89, 55.51, 4.0, ""],
        ["Madagascar", "TNR", "Ivato Airport", "MG", -18.8, 47.48, 3.0, ""],
        ["Cape Verde", "SID", "Amilcar Cabral Airport", "CV", 16.74, -22.95, -1.0, ""],
        ["London", "LHR", "Heathrow Airport", "GB", 51.47, -0.45, 0.0, "eu"],
        ["Manchester", "MAN", "Manchester Airport", "GB", 53.36, -2.27, 0.0, "eu"],
        ["Birmingham", "BHX", "Birmingham Airport", "GB", 52.45, -1.75, 0.0, "eu"],
        ["Edinburgh", "EDI", "Edinburgh Airport", "GB", 55.95, -3.37, 0.0, "eu"],
        ["Dublin", "DUB", "Dublin Airport", "IE", 53.43, -6.27, 0.0, "eu"],
        ["Paris", "CDG", "Charles de Gaulle Airport", "FR", 49.01, 2.55, 1.0, "eu"],
        ["Nice", "NCE", "Nice Cote d'Azur Airport", "FR", 43.66, 7.21, 1.0, "eu"],
        ["Lyon", "LYS", "Saint-Exupery Airport", "FR", 45.73, 5.08, 1.0, "eu"],
        ["Marseille", "MRS", "Marseille Provence Airport", "FR", 43.44, 5.22, 1.0, "eu"],
        ["Rome", "FCO", "Fiumicino Airport", "IT", 41.8, 12.25, 1.0, "eu"],
        ["Milan", "MXP", "Malpensa Airport", "IT", 45.63, 8.72, 1.0, "eu"],
        ["Venice", "VCE", "Marco Polo Airport", "IT", 45.51, 12.35, 1.0, "eu"],
        ["Naples", "NAP", "Capodichino Airport", "IT", 40.89, 14.29, 1.0, "eu"],
        ["Florence", "FLR", "Peretola Airport", "IT", 43.81, 11.2, 1.0, "eu"],
        ["Sicily", "CTA", "Catania Airport", "IT", 37.47, 15.07, 1.0, "eu"],
        ["Sardinia", "CAG", "Cagliari Airport", "IT", 39.25, 9.05, 1.0, "eu"],
        ["Madrid", "MAD", "Barajas Airport", "ES", 40.47, -3.57, 1.0, "eu"],
        ["Barcelona", "BCN", "El Prat Airport", "ES", 41.3, 2.08, 1.0, "eu"],
        ["Valencia", "VLC", "Valencia Airport", "ES", 39.49, -0.48, 1.0, "eu"],
        ["Seville", "SVQ", "Seville Airport", "ES", 37.42, -5.9, 1.0, "eu"],
        ["Malaga", "AGP", "Malaga Airport", "ES", 36.67, -4.5, 1.0, "eu"],
        ["Mallorca", "PMI", "Palma de Mallorca Airport", "ES", 39.55, 2.74, 1.0, "eu"],
        ["Ibiza", "IBZ", "Ibiza Airport", "ES", 38.87, 1.37, 1.0, "eu"],
        ["Tenerife", "TFS", "Tenerife South Airport", "ES", 28.04, -16.57, 0.0, "eu"],
        ["Gran Canaria", "LPA", "Gran Canaria Airport", "ES", 27.93, -15.39, 0.0, "eu"],
        ["Lisbon", "LIS", "Humberto Delgado Airport", "PT", 38.77, -9.13, 0.0, "eu"],
        ["Porto", "OPO", "Francisco Sa Carneiro Airport", "PT", 41.24, -8.68, 0.0, "eu"],
        ["Madeira", "FNC", "Madeira Airport", "PT", 32.69, -16.77, 0.0, "eu"],
        ["Azores", "PDL", "Joao Paulo II Airport", "PT", 37.74, -25.7, -1.0, "eu"],
        ["Amsterdam", "AMS", "Schiphol Airport", "NL", 52.31, 4.76, 1.0, "eu"],
        ["Brussels", "BRU", "Brussels Airport", "BE", 50.9, 4.48, 1.0, "eu"],
        ["Frankfurt", "FRA", "Frankfurt Airport", "DE", 50.03, 8.57, 1.0, "eu"],
        ["Munich", "MUC", "Munich Airport", "DE", 48.35, 11.79, 1.0, "eu"],
        ["Berlin", "BER", "Brandenburg Airport", "DE", 52.36, 13.5, 1.0, "eu"],
        ["Hamburg", "HAM", "Hamburg Airport", "DE", 53.63, 9.99, 1.0, "eu"],
        ["Dusseldorf", "DUS", "Dusseldorf Airport", "DE", 51.29, 6.77, 1.0, "eu"],
        ["Zurich", "ZRH", "Zurich Airport", "CH", 47.46, 8.55, 1.0, "eu"],
        ["Geneva", "GVA", "Geneva Airport", "CH", 46.24, 6.11, 1.0, "eu"],
        ["Vienna", "VIE", "Vienna Airport", "AT", 48.11, 16.57, 1.0, "eu"],
        ["Prague", "PRG", "Vaclav Havel Airport", "CZ", 50.1, 14.26, 1.0, "eu"],
        ["Budapest", "BUD", "Ferenc Liszt Airport", "HU", 47.44, 19.26, 1.0, "eu"],
        ["Warsaw", "WAW", "Chopin Airport", "PL", 52.17, 20.97, 1.0, "eu"],
        ["Athens", "ATH", "Athens Airport", "GR", 37.94, 23.94, 2.0, "eu"],
        ["Santorini", "JTR", "Santorini Airport", "GR", 36.4, 25.48, 2.0, "eu"],
        ["Mykonos", "JMK", "Mykonos Airport", "GR", 37.44, 25.35, 2.0, "eu"],
        ["Crete", "HER", "Heraklion Airport", "GR", 35.34, 25.18, 2.0, "eu"],
        ["Rhodes", "RHO", "Rhodes Airport", "GR", 36.41, 28.09, 2.0, "eu"],
        ["Corfu", "CFU", "Corfu Airport", "GR", 39.6, 19.91, 2.0, "eu"],
        ["Malta", "MLA", "Malta International Airport", "MT", 35.86, 14.48, 1.0, "eu"],
        ["Copenhagen", "CPH", "Copenhagen Airport", "DK", 55.62, 12.65, 1.0, "eu"],
        ["Stockholm", "ARN", "Arlanda Airport", "SE", 59.65, 17.92, 1.0, "eu"],
        ["Oslo", "OSL", "Gardermoen Airport", "NO", 60.19, 11.1, 1.0, "eu"],
        ["Helsinki", "HEL", "Helsinki Airport", "FI", 60.32, 24.96, 2.0, "eu"],
        ["Reykjavik", "KEF", "Keflavik Airport", "IS", 63.99, -22.62, 0.0, ""],
        ["Bucharest", "OTP", "Henri Coanda Airport", "RO", 44.57, 26.08, 2.0, "eu"],
        ["Sofia", "SOF", "Sofia Airport", "BG", 42.7, 23.41, 2.0, "eu"],
        ["Belgrade", "BEG", "Nikola Tesla Airport", "RS", 44.82, 20.31, 1.0, "eu"],
        ["Dubrovnik", "DBV", "Dubrovnik Airport", "HR", 42.56, 18.27, 1.0, "eu"],
        ["Split", "SPU", "Split Airport", "HR", 43.54, 16.3, 1.0, "eu"],
        ["Tirana", "TIA", "Tirana Airport", "AL", 41.41, 19.72, 1.0, "eu"],
        ["Moscow", "SVO", "Sheremetyevo Airport", "RU", 55.97, 37.41, 3.0, ""],
        ["Baku", "GYD", "Heydar Aliyev Airport", "AZ", 40.47, 50.05, 4.0, ""],
        ["Tbilisi", "TBS", "Tbilisi Airport", "GE", 41.67, 44.95, 4.0, ""],
        ["Tashkent", "TAS", "Tashkent Airport", "UZ", 41.26, 69.28, 5.0, ""],
        ["Delhi", "DEL", "Indira Gandhi Airport", "IN", 28.56, 77.1, 5.5, ""],
        ["Mumbai", "BOM", "Chhatrapati Shivaji Airport", "IN", 19.09, 72.87, 5.5, ""],
        ["Colombo", "CMB", "Bandaranaike Airport", "LK", 7.18, 79.88, 5.5, ""],
        ["Male", "MLE", "Velana International Airport", "MV", 4.19, 73.53, 5.0, ""],
        ["Dhaka", "DAC", "Hazrat Shahjalal Airport", "BD", 23.84, 90.4, 6.0, ""],
        ["Karachi", "KHI", "Jinnah International Airport", "PK", 24.91, 67.16, 5.0, ""],
        ["Lahore", "LHE", "Allama Iqbal Airport", "PK", 31.52, 74.4, 5.0, ""],
        ["Islamabad", "ISB", "Islamabad Airport", "PK", 33.55, 72.83, 5.0, ""],
        ["Kathmandu", "KTM", "Tribhuvan Airport", "NP", 27.7, 85.36, 5.75, ""],
        ["Bangkok", "BKK", "Suvarnabhumi Airport", "TH", 13.69, 100.75, 7.0, ""],
        ["Phuket", "HKT", "Phuket Airport", "TH", 8.11, 98.32, 7.0, ""],
        ["Koh Samui", "USM", "Samui Airport", "TH", 9.55, 100.06, 7.0, ""],
        ["Chiang Mai", "CNX", "Chiang Mai Airport", "TH", 18.77, 98.96, 7.0, ""],
        ["Singapore", "SIN", "Changi Airport", "SG", 1.36, 103.99, 8.0, ""],
        ["Kuala Lumpur", "KUL", "Kuala Lumpur International Airport", "MY", 2.75, 101.71, 8.0, ""],
        ["Penang", "PEN", "Penang Airport", "MY", 5.3, 100.28, 8.0, ""],
        ["Langkawi", "LGK", "Langkawi Airport", "MY", 6.33, 99.73, 8.0, ""],
        ["Jakarta", "CGK", "Soekarno-Hatta Airport", "ID", -6.13, 106.66, 7.0, ""],
        ["Bali", "DPS", "Ngurah Rai Airport", "ID", -8.75, 115.17, 8.0, ""],
        ["Manila", "MNL", "Ninoy Aquino Airport", "PH", 14.51, 121.02, 8.0, ""],
        ["Cebu", "CEB", "Mactan-Cebu Airport", "PH", 10.31, 123.98, 8.0, ""],
        ["Hanoi", "HAN", "Noi Bai Airport", "VN", 21.22, 105.81, 7.0, ""],
        ["Ho Chi Minh City", "SGN", "Tan Son Nhat Airport", "VN", 10.82, 106.65, 7.0, ""],
        ["Hong Kong", "HKG", "Hong Kong Airport", "HK", 22.31, 113.91, 8.0, ""],
        ["Shanghai", "PVG", "Pudong Airport", "CN", 31.14, 121.81, 8.0, ""],
        ["Beijing", "PEK", "Capital Airport", "CN", 40.08, 116.58, 8.0, ""],
        ["Guangzhou", "CAN", "Baiyun Airport", "CN", 23.39, 113.3, 8.0, ""],
        ["Taipei", "TPE", "Taoyuan Airport", "TW", 25.08, 121.23, 8.0, ""],
        ["Seoul", "ICN", "Incheon Airport", "KR", 37.46, 126.44, 9.0, ""],
        ["Jeju", "CJU", "Jeju Airport", "KR", 33.51, 126.49, 9.0, ""],
        ["Tokyo", "HND", "Haneda Airport", "JP", 35.55, 139.78, 9.0, ""],
        ["Osaka", "KIX", "Kansai Airport", "JP", 34.43, 135.24, 9.0, ""],
        ["Okinawa", "OKA", "Naha Airport", "JP", 26.2, 127.65, 9.0, ""],
        ["Sydney", "SYD", "Kingsford Smith Airport", "AU", -33.94, 151.18, 10.0, "au"],
        ["Melbourne", "MEL", "Melbourne Airport", "AU", -37.67, 144.84, 10.0, "au"],
        ["Auckland", "AKL", "Auckland Airport", "NZ", -37.01, 174.79, 12.0, "nz"],
        ["Fiji", "NAN", "Nadi Airport", "FJ", -17.76, 177.44, 12.0, ""],
        ["Tahiti", "PPT", "Faaa Airport", "PF", -17.56, -149.61, -10.0, ""],
        ["Honolulu", "HNL", "Daniel K. Inouye Airport", "US", 21.32, -157.92, -10.0, ""],
        ["New York", "JFK", "John F. Kennedy Airport", "US", 40.64, -73.78, -5.0, "us"],
        ["Washington", "IAD", "Dulles Airport", "US", 38.95, -77.46, -5.0, "us"],
        ["Boston", "BOS", "Logan Airport", "US", 42.36, -71.01, -5.0, "us"],
        ["Chicago", "ORD", "O'Hare Airport", "US", 41.98, -87.9, -6.0, "us"],
        ["Atlanta", "ATL", "Hartsfield-Jackson Airport", "US", 33.64, -84.43, -5.0, "us"],
        ["Miami", "MIA", "Miami Airport", "US", 25.79, -80.29, -5.0, "us"],
        ["Orlando", "MCO", "Orlando Airport", "US", 28.43, -81.31, -5.0, "us"],
        ["Houston", "IAH", "Bush Airport", "US", 29.98, -95.34, -6.0, "us"],
        ["Dallas", "DFW", "Dallas/Fort Worth Airport", "US", 32.9, -97.04, -6.0, "us"],
        ["Austin", "AUS", "Austin-Bergstrom Airport", "US", 30.19, -97.67, -6.0, "us"],
        ["Denver", "DEN", "Denver Airport", "US", 39.86, -104.67, -7.0, "us"],
        ["Las Vegas", "LAS", "Harry Reid Airport", "US", 36.08, -115.15, -8.0, "us"],
        ["Los Angeles", "LAX", "Los Angeles Airport", "US", 33.94, -118.41, -8.0, "us"],
        ["San Francisco", "SFO", "San Francisco Airport", "US", 37.62, -122.38, -8.0, "us"],
        ["Seattle", "SEA", "Seattle-Tacoma Airport", "US", 47.45, -122.31, -8.0, "us"],
        ["Toronto", "YYZ", "Pearson Airport", "CA", 43.68, -79.63, -5.0, "us"],
        ["Montreal", "YUL", "Trudeau Airport", "CA", 45.47, -73.74, -5.0, "us"],
        ["Vancouver", "YVR", "Vancouver Airport", "CA", 49.19, -123.18, -8.0, "us"],
        ["Mexico City", "MEX", "Benito Juarez Airport", "MX", 19.44, -99.07, -6.0, ""],
        ["Cancun", "CUN", "Cancun Airport", "MX", 21.04, -86.87, -5.0, ""],
        ["Havana", "HAV", "Jose Marti Airport", "CU", 22.99, -82.41, -5.0, "us"],
        ["Nassau", "NAS", "Lynden Pindling Airport", "BS", 25.04, -77.47, -5.0, "us"],
        ["Jamaica", "MBJ", "Sangster Airport", "JM", 18.5, -77.91, -5.0, ""],
        ["Punta Cana", "PUJ", "Punta Cana Airport", "DO", 18.57, -68.36, -4.0, ""],
        ["Barbados", "BGI", "Grantley Adams Airport", "BB", 13.07, -59.49, -4.0, ""],
        ["Sao Paulo", "GRU", "Guarulhos Airport", "BR", -23.43, -46.47, -3.0, ""],
        ["Rio de Janeiro", "GIG", "Galeao Airport", "BR", -22.81, -43.25, -3.0, ""],
        ["Buenos Aires", "EZE", "Ezeiza Airport", "AR", -34.82, -58.54, -3.0, ""],
        ["Bogota", "BOG", "El Dorado Airport", "CO", 4.7, -74.15, -5.0, ""],
        ["Lima", "LIM", "Jorge Chavez Airport", "PE", -12.02, -77.11, -5.0, ""],
        ["Santiago", "SCL", "Arturo Merino Benitez Airport", "CL", -33.39, -70.79, -4.0, "cl"]
    ];

    var CITY_ALIASES = {
        "maldives": "male", "malé": "male",
        "bali island": "bali", "denpasar": "bali",
        "mallorca island": "mallorca", "majorca": "mallorca", "palma": "mallorca",
        "crete island": "crete", "heraklion": "crete",
        "sicily island": "sicily", "catania": "sicily", "palermo": "sicily",
        "sardinia island": "sardinia", "cagliari": "sardinia",
        "valletta": "malta",
        "cyprus": "larnaca",
        "hawaii": "honolulu",
        "bahamas": "nassau",
        "montego bay": "jamaica", "kingston": "jamaica",
        "bridgetown": "barbados",
        "papeete": "tahiti",
        "nadi": "fiji",
        "canary islands": "tenerife", "canaries": "tenerife",
        "ponta delgada": "azores",
        "mahe": "seychelles",
        "antananarivo": "madagascar",
        "sal": "cape verde",
        "naha": "okinawa",
        "ko samui": "koh samui", "samui": "koh samui",
        "egypt": "cairo", "misr": "cairo",
        "sharm": "sharm el sheikh", "sharm el-sheikh": "sharm el sheikh",
        "uk": "london", "united kingdom": "london", "england": "london",
        "scotland": "edinburgh", "ireland": "dublin",
        "uae": "dubai", "united arab emirates": "dubai",
        "saudi arabia": "riyadh", "saudi": "riyadh",
        "jordan": "amman", "lebanon": "beirut", "iraq": "baghdad",
        "oman": "muscat", "qatar": "doha", "kuwait city": "kuwait",
        "turkey": "istanbul", "turkiye": "istanbul",
        "tunisia": "tunis", "morocco": "casablanca", "algeria": "algiers",
        "libya": "tripoli", "sudan": "khartoum", "ethiopia": "addis ababa",
        "kenya": "nairobi", "tanzania": "dar es salaam", "uganda": "entebbe",
        "rwanda": "kigali", "south africa": "johannesburg", "nigeria": "lagos",
        "ghana": "accra", "senegal": "dakar",
        "france": "paris", "italy": "rome", "roma": "rome", "milano": "milan",
        "venezia": "venice", "napoli": "naples", "firenze": "florence",
        "spain": "madrid", "portugal": "lisbon", "netherlands": "amsterdam",
        "holland": "amsterdam", "belgium": "brussels", "germany": "frankfurt",
        "munchen": "munich", "switzerland": "zurich", "austria": "vienna",
        "wien": "vienna", "czech republic": "prague", "hungary": "budapest",
        "poland": "warsaw", "greece": "athens", "denmark": "copenhagen",
        "sweden": "stockholm", "norway": "oslo", "finland": "helsinki",
        "iceland": "reykjavik", "romania": "bucharest", "bulgaria": "sofia",
        "serbia": "belgrade", "croatia": "split", "albania": "tirana",
        "russia": "moscow", "azerbaijan": "baku", "georgia": "tbilisi",
        "uzbekistan": "tashkent",
        "india": "delhi", "new delhi": "delhi", "bombay": "mumbai",
        "sri lanka": "colombo", "bangladesh": "dhaka", "pakistan": "karachi",
        "nepal": "kathmandu", "thailand": "bangkok", "malaysia": "kuala lumpur",
        "kl": "kuala lumpur", "indonesia": "jakarta", "philippines": "manila",
        "vietnam": "hanoi", "saigon": "ho chi minh city", "hcmc": "ho chi minh city",
        "china": "beijing", "peking": "beijing", "taiwan": "taipei",
        "south korea": "seoul", "korea": "seoul", "japan": "tokyo",
        "australia": "sydney", "new zealand": "auckland",
        "usa": "new york", "us": "new york", "united states": "new york",
        "new york city": "new york", "nyc": "new york", "ny": "new york",
        "dc": "washington", "washington dc": "washington",
        "la": "los angeles", "sf": "san francisco",
        "canada": "toronto", "mexico": "mexico city", "cuba": "havana",
        "brazil": "sao paulo", "argentina": "buenos aires",
        "colombia": "bogota", "peru": "lima", "chile": "santiago",
        "القاهرة": "cairo", "الاسكندرية": "alexandria", "شرم الشيخ": "sharm el sheikh",
        "الغردقة": "hurghada", "الاقصر": "luxor", "اسوان": "aswan",
        "مرسي علم": "marsa alam", "دبي": "dubai", "ابو ظبي": "abu dhabi",
        "ابوظبي": "abu dhabi", "الشارقة": "sharjah", "الدوحة": "doha",
        "البحرين": "bahrain", "المنامة": "bahrain", "الكويت": "kuwait",
        "مسقط": "muscat", "الرياض": "riyadh", "جدة": "jeddah",
        "المدينه المنوره": "medina", "الدمام": "dammam", "عمان": "amman",
        "العقبة": "aqaba", "بيروت": "beirut", "بغداد": "baghdad",
        "اسطنبول": "istanbul", "انقره": "ankara", "انطاليا": "antalya",
        "تونس": "tunis", "الجزائر": "algiers", "الدار البيضاء": "casablanca",
        "مراكش": "marrakech", "طرابلس": "tripoli", "الخرطوم": "khartoum",
        "نيروبي": "nairobi", "زنجبار": "zanzibar", "جوهانسبرج": "johannesburg",
        "لندن": "london", "مانشستر": "manchester", "دبلن": "dublin",
        "باريس": "paris", "نيس": "nice", "روما": "rome", "ميلان": "milan",
        "البندقيه": "venice", "مدريد": "madrid", "برشلونه": "barcelona",
        "لشبونه": "lisbon", "امستردام": "amsterdam", "بروكسل": "brussels",
        "فرانكفورت": "frankfurt", "ميونخ": "munich", "برلين": "berlin",
        "زيورخ": "zurich", "جنيف": "geneva", "فيينا": "vienna", "براغ": "prague",
        "بودابست": "budapest", "وارسو": "warsaw", "اثينا": "athens",
        "مالطا": "malta", "كوبنهاجن": "copenhagen", "ستوكهولم": "stockholm",
        "موسكو": "moscow", "المالديف": "male", "ماليه": "male", "بالي": "bali",
        "بانكوك": "bangkok", "بوكيت": "phuket", "سنغافوره": "singapore",
        "كوالالمبور": "kuala lumpur", "جاكرتا": "jakarta", "مانيلا": "manila",
        "هونغ كونغ": "hong kong", "بكين": "beijing", "شنغهاي": "shanghai",
        "سيول": "seoul", "طوكيو": "tokyo", "اوساكا": "osaka",
        "دلهي": "delhi", "مومباي": "mumbai", "كولومبو": "colombo",
        "كراتشي": "karachi", "سيدني": "sydney", "ملبورن": "melbourne",
        "نيويورك": "new york", "واشنطن": "washington", "شيكاغو": "chicago",
        "ميامي": "miami", "لوس انجلوس": "los angeles", "سان فرانسيسكو": "san francisco",
        "تورنتو": "toronto", "مونتريال": "montreal", "فانكوفر": "vancouver",
        "مكسيكو سيتي": "mexico city", "كانكون": "cancun", "هافانا": "havana",
        "ساو باولو": "sao paulo", "بوينس ايرس": "buenos aires"
    };

    function normalizeKey(text) {
        return String(text)
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[\u0623\u0625\u0622]/g, "\u0627")
            .replace(/\u0649/g, "\u064A")
            .replace(/\u0629/g, "\u0647")
            .replace(/[^\p{L}\p{N}\s]/gu, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    var CITY_BY_NAME = {};
    var CITY_BY_CODE = {};
    var CITY_LIST = [];

    CITY_ROWS.forEach(function (r) {
        var info = {
            city: r[0], code: r[1], airport: r[2], country: r[3],
            lat: r[4], lon: r[5], utc: r[6], dst: r[7]
        };
        CITY_LIST.push(info);
        CITY_BY_NAME[normalizeKey(r[0])] = info;
        CITY_BY_CODE[r[1]] = info;
    });

    Object.keys(CITY_ALIASES).forEach(function (alias) {
        var target = CITY_BY_NAME[normalizeKey(CITY_ALIASES[alias])];
        if (target) CITY_BY_NAME[normalizeKey(alias)] = target;
    });

    function uniqueCities(keys) {
        var list = [];
        keys.forEach(function (k) {
            if (list.indexOf(CITY_BY_NAME[k]) === -1) list.push(CITY_BY_NAME[k]);
        });
        return list;
    }

    function resolveCity(raw) {
        if (!raw || !raw.trim()) return null;

        var text = raw.trim();
        var codeInBrackets = text.match(/\(([A-Za-z]{3})\)/);
        var name = text.replace(/\(.*?\)/g, "").split(",")[0].trim();
        var key = normalizeKey(name);

        if (CITY_BY_NAME[key]) return CITY_BY_NAME[key];

        if (codeInBrackets && CITY_BY_CODE[codeInBrackets[1].toUpperCase()]) {
            return CITY_BY_CODE[codeInBrackets[1].toUpperCase()];
        }

        if (/^[a-z]{3}$/i.test(name) && CITY_BY_CODE[name.toUpperCase()]) {
            return CITY_BY_CODE[name.toUpperCase()];
        }

        var suggestions = [];

        if (key.length >= 3) {
            var names = Object.keys(CITY_BY_NAME);
            var starts = uniqueCities(names.filter(function (k) { return k.indexOf(key) === 0; }));
            if (starts.length === 1) return starts[0];

            var candidates = starts.length
                ? starts
                : uniqueCities(names.filter(function (k) { return k.indexOf(key) !== -1; }));
            if (candidates.length === 1) return candidates[0];

            suggestions = candidates.slice(0, 5).map(function (c) { return c.city; });
        }

        return {
            city: titleCase(name || text),
            code: codeInBrackets ? codeInBrackets[1].toUpperCase() : "---",
            airport: "Airport not listed",
            country: "",
            lat: null,
            lon: null,
            utc: null,
            dst: "",
            unknown: true,
            suggestions: suggestions
        };
    }

    function samePlace(a, b) {
        if (a.code !== "---" || b.code !== "---") return a.code === b.code;
        return a.city.toLowerCase() === b.city.toLowerCase();
    }

    var DST_RULES = {
        eu: { start: [2, 0, -1], end: [9, 0, -1] },
        us: { start: [2, 0, 2], end: [10, 0, 1] },
        eg: { start: [3, 5, -1], end: [9, 4, -1] },
        au: { start: [9, 0, 1], end: [3, 0, 1], south: true },
        nz: { start: [8, 0, -1], end: [3, 0, 1], south: true },
        cl: { start: [8, 0, 1], end: [3, 0, 1], south: true }
    };

    function nthWeekdayOfMonth(year, month, weekday, n) {
        if (n > 0) {
            var first = new Date(year, month, 1);
            var shift = (weekday - first.getDay() + 7) % 7;
            return new Date(year, month, 1 + shift + (n - 1) * 7);
        }
        var last = new Date(year, month + 1, 0);
        var back = (last.getDay() - weekday + 7) % 7;
        return new Date(year, month, last.getDate() - back);
    }

    function isDst(rule, date) {
        var r = DST_RULES[rule];
        if (!r) return false;
        var year = date.getFullYear();
        var start = nthWeekdayOfMonth(year, r.start[0], r.start[1], r.start[2]);
        var end = nthWeekdayOfMonth(year, r.end[0], r.end[1], r.end[2]);
        return r.south ? (date >= start || date < end) : (date >= start && date < end);
    }

    function utcOffsetOn(city, date) {
        return city.utc + (isDst(city.dst, date) ? 1 : 0);
    }

    function distanceKm(a, b) {
        if (a.lat === null || b.lat === null) return null;
        var rad = Math.PI / 180;
        var dLat = (b.lat - a.lat) * rad;
        var dLon = (b.lon - a.lon) * rad;
        var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(a.lat * rad) * Math.cos(b.lat * rad) *
                Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
    }

    function parseDate(str) {
        if (!str) return null;
        var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str.trim());
        if (!m) return null;

        var y = Number(m[1]);
        var mo = Number(m[2]) - 1;
        var d = Number(m[3]);
        var date = new Date(y, mo, d);

        if (date.getFullYear() !== y || date.getMonth() !== mo || date.getDate() !== d) {
            return null;
        }
        return date;
    }

    function parseDisplayDate(str) {
        var m = /^(\d{1,2})\s+([A-Za-z]{3})[A-Za-z]*\s+(\d{4})$/.exec((str || "").trim());
        if (!m) return null;
        var month = MONTHS.map(function (x) { return x.toLowerCase(); }).indexOf(m[2].toLowerCase());
        if (month === -1) return null;
        return new Date(Number(m[3]), month, Number(m[1]));
    }

    function formatDate(date) {
        return date.getDate() + " " + MONTHS[date.getMonth()] + " " + date.getFullYear();
    }

    function today() {
        var now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), now.getDate());
    }

    var fromCityEl = $("#from-city");
    var toCityEl = $("#to-city");
    var departureEl = $("#departure-date");
    var returnEl = $("#return-date");
    var passengerEl = $("#passenger-count");
    var classEl = $("#travel-class");
    var editSearchLink = $(".edit-search");

    var flightsSection = $(".flights-section");
    var resultsTop = $(".results-top");
    var countText = $(".results-top p");
    var sortSelect = $("#sort");

    var filtersBox = $(".filters");
    var resetLink = $(".filter-heading a");
    var priceSlider = $('.filter-section input[type="range"]');
    var priceValues = $$(".price-values span");

    if (!flightsSection) return;

    var extraCSS = [
        ".flight-card.is-hidden{display:none !important;}",
        ".flight-card.is-booked{border-color:#2e8b57;}",
        ".select-btn{cursor:pointer;}",
        ".select-btn.is-booked{background:#2e8b57;pointer-events:none;}",
        ".next-day{font-size:11px;font-weight:700;color:#a97928;margin-left:4px;vertical-align:super;}",
        ".price-total{font-size:11px;color:#6b7a90;margin:-4px 0 10px;}",
        ".search-notice{background:#fff5df;border:1px solid #f0d9a8;color:#7a5718;",
        "padding:12px 16px;border-radius:7px;font-size:13px;margin-bottom:16px;}",
        ".no-results{background:white;border:1px dashed #d5dae3;border-radius:9px;",
        "padding:40px 20px;text-align:center;}",
        ".no-results .no-results-icon{font-size:34px;margin-bottom:8px;}",
        ".no-results h3{color:#172d50;font-size:20px;margin-bottom:6px;}",
        ".no-results p{color:#6b7a90;font-size:14px;margin-bottom:18px;}",
        ".no-results-btn,.bm-btn{background:#c9973e;color:white;border:none;border-radius:5px;",
        "padding:10px 18px;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit;",
        "text-decoration:none;display:inline-block;transition:0.3s;}",
        ".no-results-btn:hover,.bm-btn:hover{background:#a97928;}",
        ".bm-btn.secondary{background:#eef1f6;color:#172d50;}",
        ".bm-btn.secondary:hover{background:#dde3ed;}",
        ".booking-modal{position:fixed;inset:0;background:rgba(23,45,80,0.55);display:flex;",
        "align-items:center;justify-content:center;z-index:1000;padding:16px;}",
        ".booking-modal-box{position:relative;background:white;border-radius:10px;padding:28px;",
        "width:100%;max-width:440px;max-height:90vh;overflow:auto;color:#182943;}",
        ".bm-close{position:absolute;top:10px;right:14px;background:none;border:none;",
        "font-size:26px;line-height:1;color:#6b7a90;cursor:pointer;}",
        ".booking-modal h3{font-family:'Playfair Display',serif;color:#172d50;font-size:22px;margin-bottom:4px;}",
        ".bm-sub{color:#6b7a90;font-size:13px;margin-bottom:16px;}",
        ".bm-list{list-style:none;margin:0 0 18px;padding:0;border-top:1px solid #e8ebf0;}",
        ".bm-list li{display:flex;justify-content:space-between;gap:12px;padding:9px 0;",
        "border-bottom:1px solid #e8ebf0;font-size:14px;}",
        ".bm-list li span{color:#6b7a90;}",
        ".bm-list li strong{text-align:right;}",
        ".bm-list li.total strong{color:#a97928;font-size:16px;}",
        ".bm-field label{display:block;font-size:12px;font-weight:600;margin-bottom:6px;}",
        ".bm-field input{width:100%;padding:11px 12px;border:1px solid #d5dae3;border-radius:5px;",
        "font-size:14px;font-family:inherit;}",
        ".bm-field input:focus{outline:2px solid #c9973e;border-color:#c9973e;}",
        ".bm-error{color:#b3261e;font-size:12px;min-height:18px;margin:6px 0 10px;}",
        ".bm-actions{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;}",
        ".bm-success{text-align:center;}",
        ".bm-check{width:54px;height:54px;border-radius:50%;background:#e4f5ec;color:#2e8b57;",
        "font-size:28px;display:flex;align-items:center;justify-content:center;margin:0 auto 12px;}",
        ".bm-ref{font-size:30px;font-weight:700;letter-spacing:4px;color:#172d50;",
        "background:#f6f8fb;border:1px dashed #c9973e;border-radius:7px;padding:12px;margin:14px 0;}"
    ].join("");

    document.head.appendChild(h("style", { text: extraCSS }));

    var params = new URLSearchParams(window.location.search);

    function readDefaultCity(el, fallbackCode, fallbackAirport) {
        var span = el ? $("span", el) : null;
        var code = span ? span.textContent.trim() : fallbackCode;
        var city = el ? el.textContent.replace(code, "").trim() : "";

        if (CITY_BY_CODE[code]) return CITY_BY_CODE[code];

        return {
            city: city, code: code, airport: fallbackAirport,
            country: "", lat: null, lon: null, utc: null, dst: ""
        };
    }

    var defaultDepartureText = departureEl ? departureEl.textContent.trim() : "";

    var search = {
        from: readDefaultCity(fromCityEl, "CAI", "Cairo Airport"),
        to: readDefaultCity(toCityEl, "LHR", "Heathrow Airport"),
        trip: "round",
        departureDate: parseDisplayDate(defaultDepartureText),
        returnDate: null,
        departureText: defaultDepartureText,
        returnText: returnEl ? returnEl.textContent.trim() : "Not selected",
        passengers: 1,
        travelClass: "economy",
        invalid: false
    };

    var notices = [];

    function setCityBlock(el, info) {
        if (!el) return;
        el.textContent = "";
        el.appendChild(document.createTextNode(info.city + " "));
        el.appendChild(h("span", { text: info.code }));
    }

    function applySearchFromURL() {
        var hasAnything = ["from", "to", "departure", "return", "passengers", "class", "trip"]
            .some(function (k) { return params.has(k); });

        if (!hasAnything) return;

        var trip = (params.get("trip") || "round").toLowerCase();
        if (["round", "oneway", "multi"].indexOf(trip) === -1) trip = "round";
        search.trip = trip;

        var from = resolveCity(params.get("from"));
        var to = resolveCity(params.get("to"));

        if (from) search.from = from;
        if (to) search.to = to;

        setCityBlock(fromCityEl, search.from);
        setCityBlock(toCityEl, search.to);

        [search.from, search.to].forEach(function (place) {
            if (!place.unknown) return;

            if (place.suggestions.length > 1) {
                notices.push("\"" + place.city + "\" matches several places (" +
                             place.suggestions.join(", ") + "). Please choose one from Edit Search.");
                search.invalid = true;
            } else {
                notices.push("We couldn't find \"" + place.city +
                             "\" in our destinations list, so these results are estimates. Please check the spelling.");
            }
        });

        if (!search.invalid && samePlace(search.from, search.to)) {
            notices.push("Departure and destination are the same city. Please edit your search.");
        }

        var dep = parseDate(params.get("departure"));
        if (dep) {
            search.departureDate = dep;
            search.departureText = formatDate(dep);
            if (dep < today()) {
                notices.push("The departure date you selected is in the past.");
            }
        } else if (params.get("departure")) {
            notices.push("The departure date is not valid. Please edit your search.");
        }

        var ret = parseDate(params.get("return"));
        if (trip === "oneway") {
            search.returnText = "One way";
        } else if (ret) {
            search.returnDate = ret;
            search.returnText = formatDate(ret);
            if (dep && ret < dep) {
                notices.push("Error: Return date (" + formatDate(ret) + ") cannot be before the departure date (" + formatDate(dep) + "). Please choose a valid return date.");
                search.invalid = true;
                search.invalidReason = "date";
            }
        } else {
            search.returnText = "Not selected";
        }

        var pax = parseInt(params.get("passengers"), 10);
        if (isNaN(pax) || pax < 1) pax = 1;
        if (pax > 9) pax = 9;
        search.passengers = pax;

        var cls = (params.get("class") || "economy").toLowerCase();
        if (!CLASS_LABEL.hasOwnProperty(cls)) cls = "economy";
        search.travelClass = cls;
    }

    function paintSummary() {
        if (departureEl) departureEl.textContent = search.departureText;
        if (returnEl) returnEl.textContent = search.returnText;
        if (passengerEl) {
            passengerEl.textContent = search.passengers + (search.passengers === 1 ? " Adult" : " Adults");
        }
        if (classEl) classEl.textContent = CLASS_LABEL[search.travelClass];

        document.title = "Flights " + search.from.code + " \u2192 " + search.to.code + " | WEBO";

        if (editSearchLink) {
            editSearchLink.setAttribute("href", "ebooking.html" + window.location.search + "#booking");
        }

        $$(".nav-links a").forEach(function (a) {
            if (a.textContent.trim().toLowerCase() === "manage booking") {
                a.setAttribute("href", "manage-booking.html");
            }
        });
    }

    applySearchFromURL();
    paintSummary();

    var isRoundTrip = search.trip === "round" && search.returnDate !== null;
    var routeKm = distanceKm(search.from, search.to);
    var travelDate = search.departureDate || today();

    store.set(STORAGE_LAST_SEARCH, {
        from: search.from,
        to: search.to,
        trip: search.trip,
        departure: search.departureText,
        returnDate: search.returnText,
        passengers: search.passengers,
        travelClass: search.travelClass
    });

    notices.forEach(function (msg) {
        var box = h("div", { "class": "search-notice", role: "alert", text: msg });
        flightsSection.insertBefore(box, resultsTop.nextSibling);
    });

    function textOf(root, selector) {
        var node = $(selector, root);
        return node ? node.textContent.trim() : "";
    }

    function timeToMinutes(str) {
        var m = /(\d{1,2}):(\d{2})/.exec(str);
        return m ? Number(m[1]) * 60 + Number(m[2]) : 0;
    }

    function minutesToTime(total) {
        var minutes = ((total % 1440) + 1440) % 1440;
        return pad2(Math.floor(minutes / 60)) + ":" + pad2(minutes % 60);
    }

    function durationToMinutes(str) {
        var hours = /(\d+)\s*h/i.exec(str);
        var mins = /(\d+)\s*m/i.exec(str);
        return (hours ? Number(hours[1]) : 0) * 60 + (mins ? Number(mins[1]) : 0);
    }

    function minutesToDuration(total) {
        return Math.floor(total / 60) + "h " + pad2(total % 60) + "m";
    }

    function stopsFromText(str) {
        if (/non[\s\-]?stop/i.test(str)) return 0;
        var m = /(\d+)/.exec(str);
        return m ? Number(m[1]) : 0;
    }

    function periodOf(minutes) {
        if (minutes < 12 * 60) return "morning";
        if (minutes < 18 * 60) return "afternoon";
        return "evening";
    }

    function roundTo(value, step) {
        return Math.round(value / step) * step;
    }

    function classMultiplier(cls, km) {
        if (cls === "economy") return 1;
        var business = km === null ? 2.6 : (km < 2000 ? 2.1 : (km < 5000 ? 2.8 : 3.3));
        return cls === "business" ? business : business * 1.6;
    }

    function baseEconomyEGP(km) {
        if (search.from.country === "EG" && search.to.country === "EG") {
            return 1100 + 4.2 * km;
        }
        var usd = 45 + 0.075 * Math.min(km, 1500);
        if (km > 1500) usd += 0.06 * (Math.min(km, 5000) - 1500);
        if (km > 5000) usd += 0.07 * (km - 5000);
        return usd * USD_TO_EGP;
    }

    function dateFactor() {
        var days = Math.round((travelDate - today()) / 86400000);
        var timing = 1;
        if (days >= 0) {
            if (days <= 2) timing = 1.7;
            else if (days <= 6) timing = 1.5;
            else if (days <= 13) timing = 1.28;
            else if (days <= 20) timing = 1.15;
            else if (days <= 45) timing = 1;
            else if (days <= 90) timing = 0.93;
            else timing = 0.9;
        }

        var month = travelDate.getMonth();
        var day = travelDate.getDate();
        var season = 1;
        if ((month === 11 && day >= 15) || (month === 0 && day <= 5)) season = 1.18;
        else if (month === 6 || month === 7) season = 1.12;

        var weekday = travelDate.getDay();
        var weekend = (weekday === 5 || weekday === 6) ? 1.05 : 1;

        return timing * season * weekend;
    }

    function priceForFlight(flight) {
        var cls = search.travelClass;
        var roundFactor = isRoundTrip ? ROUND_TRIP_FACTOR : 1;

        if (routeKm === null) {
            return roundTo(flight.htmlPrice * classMultiplier(cls, null) * roundFactor, 10);
        }

        var seed = hashString(flight.number + search.from.code + search.to.code + search.departureText);
        var jitter = 0.96 + (seed % 81) / 1000;
        var airline = AIRLINE_FACTOR[flight.airline.toLowerCase()] || 1;
        var stops = flight.stops > 0 ? 0.9 : 1;

        var price = baseEconomyEGP(routeKm) * airline * stops * dateFactor() * jitter *
                    classMultiplier(cls, routeKm) * roundFactor;

        return Math.max(900, roundTo(price, 10));
    }

    function scheduleForFlight(flight) {
        if (routeKm === null) {
            return {
                durationMinutes: flight.htmlDuration,
                arrMinutes: flight.htmlArrMinutes,
                dayShift: flight.htmlArrMinutes < flight.depMinutes ? 1 : 0
            };
        }

        var seed = hashString(flight.number + search.from.code + search.to.code);
        var nonstop = routeKm * 1.04 / 830 * 60 + 35 + (seed % 4) * 5;
        var duration = flight.stops > 0
            ? roundTo(nonstop * 1.08 + 110 * flight.stops, 5)
            : roundTo(nonstop, 5);

        var shift = (utcOffsetOn(search.to, travelDate) - utcOffsetOn(search.from, travelDate)) * 60;
        var total = flight.depMinutes + duration + shift;

        return {
            durationMinutes: duration,
            arrMinutes: ((total % 1440) + 1440) % 1440,
            dayShift: Math.floor(total / 1440)
        };
    }

    var flights = $$(".flight-card", flightsSection).map(function (el, index) {
        var times = $$(".flight-time", el);
        var depBlock = times[0];
        var arrBlock = times[1];

        var depTime = textOf(depBlock, "h2");
        var stopsLabel = textOf(el, ".flight-duration small");
        var priceEl = $(".flight-price h2", el);

        return {
            el: el,
            index: index,
            airline: textOf(el, ".airline h3"),
            number: textOf(el, ".airline span"),
            tag: textOf(el, ".tag"),
            depTime: depTime,
            depMinutes: timeToMinutes(depTime),
            arrTime: textOf(arrBlock, "h2"),
            arrMinutes: 0,
            dayShift: 0,
            durationText: textOf(el, ".flight-duration > span"),
            durationMinutes: 0,
            stopsLabel: stopsLabel,
            stops: stopsFromText(stopsLabel),
            period: periodOf(timeToMinutes(depTime)),
            htmlPrice: priceEl ? parseInt(priceEl.textContent.replace(/[^\d]/g, ""), 10) || 0 : 0,
            htmlDuration: durationToMinutes(textOf(el, ".flight-duration > span")),
            htmlArrMinutes: timeToMinutes(textOf(arrBlock, "h2")),
            price: 0,
            priceEl: priceEl,
            depBlock: depBlock,
            arrBlock: arrBlock
        };
    });

    var flightByElement = new Map();
    flights.forEach(function (f) { flightByElement.set(f.el, f); });

    flights.forEach(function (f) {
        var schedule = scheduleForFlight(f);
        f.durationMinutes = schedule.durationMinutes;
        f.arrMinutes = schedule.arrMinutes;
        f.dayShift = schedule.dayShift;
        f.arrTime = minutesToTime(schedule.arrMinutes);
        f.durationText = minutesToDuration(schedule.durationMinutes);
        f.price = priceForFlight(f);

        var depCode = $("strong", f.depBlock);
        var depName = $("span", f.depBlock);
        var arrCode = $("strong", f.arrBlock);
        var arrName = $("span", f.arrBlock);

        if (depCode) depCode.textContent = search.from.code;
        if (depName) depName.textContent = search.from.airport;
        if (arrCode) arrCode.textContent = search.to.code;
        if (arrName) arrName.textContent = search.to.airport;

        var arrH2 = $("h2", f.arrBlock);
        if (arrH2) {
            arrH2.textContent = f.arrTime;
            if (f.dayShift !== 0) {
                var label = (f.dayShift > 0 ? "+" : "") + f.dayShift;
                arrH2.appendChild(h("sup", { "class": "next-day", title: "Arrives on a different day", text: label }));
            }
        }

        var durationSpan = $(".flight-duration > span", f.el);
        if (durationSpan) durationSpan.textContent = f.durationText;

        if (f.priceEl) {
            f.priceEl.textContent = formatMoney(f.price);

            if (search.passengers > 1) {
                var total = h("p", {
                    "class": "price-total",
                    text: "Total for " + search.passengers + " passengers: " + formatMoney(f.price * search.passengers)
                });
                f.priceEl.insertAdjacentElement("afterend", total);
            }
        }

        var priceLabel = $(".flight-price small", f.el);
        if (priceLabel) priceLabel.textContent = isRoundTrip ? "Round trip from" : "One way from";
    });

    var groups = { stops: null, time: null, airlines: null };

    $$(".filter-section").forEach(function (section) {
        var title = textOf(section, "h3").toLowerCase();
        if (title.indexOf("stop") !== -1) groups.stops = section;
        else if (title.indexOf("time") !== -1) groups.time = section;
        else if (title.indexOf("airline") !== -1) groups.airlines = section;
    });

    function checkedLabels(section) {
        if (!section) return [];
        return $$('input[type="checkbox"]:checked', section).map(function (box) {
            return box.parentElement.textContent.trim().toLowerCase();
        });
    }

    function matchStops(flight, labels) {
        if (!labels.length) return true;
        return labels.some(function (label) {
            if (label.indexOf("non") !== -1) return flight.stops === 0;
            if (label.indexOf("+") !== -1) return flight.stops >= parseInt(label, 10);
            return flight.stops === parseInt(label, 10);
        });
    }

    function matchTime(flight, labels) {
        if (!labels.length) return true;
        return labels.indexOf(flight.period) !== -1;
    }

    function matchAirline(flight, labels) {
        if (!labels.length) return true;
        return labels.indexOf(flight.airline.toLowerCase()) !== -1;
    }

    function setupPriceSlider() {
        if (!priceSlider || !flights.length) return;

        var prices = flights.map(function (f) { return f.price; });
        var lowest = Math.min.apply(null, prices);
        var highest = Math.max.apply(null, prices);

        var step = 100;
        if (highest > 20000) step = 500;
        if (highest > 100000) step = 1000;
        if (highest < 5000) step = 50;

        var min = Math.floor(lowest / step) * step;
        var max = Math.ceil(highest / step) * step;

        priceSlider.id = priceSlider.id || "price-range";
        priceSlider.setAttribute("aria-label", "Maximum price");
        priceSlider.min = min;
        priceSlider.max = max;
        priceSlider.step = step;
        priceSlider.value = max;

        updatePriceLabels();
    }

    function updatePriceLabels() {
        if (!priceSlider || priceValues.length < 2) return;
        priceValues[0].textContent = formatMoney(priceSlider.min);
        priceValues[1].textContent = formatMoney(priceSlider.value);
    }

    function sortFlights(list, mode) {
        var m = (mode || "").toLowerCase();
        var copy = list.slice();

        var compare;
        if (m.indexOf("price") !== -1) {
            compare = function (a, b) { return a.price - b.price; };
        } else if (m.indexOf("duration") !== -1) {
            compare = function (a, b) { return a.durationMinutes - b.durationMinutes; };
        } else if (m.indexOf("earliest") !== -1) {
            compare = function (a, b) { return a.depMinutes - b.depMinutes; };
        } else {
            compare = function () { return 0; };
        }

        copy.sort(function (a, b) {
            return compare(a, b) || a.index - b.index;
        });
        return copy;
    }

    var noResultsTitle = h("h3", { text: "No flights found" });
    var noResultsText = h("p", { text: "No flight matches your filters. Try removing some filters or increasing the price range." });
    var noResultsBtn = h("button", { type: "button", "class": "no-results-btn", text: "Reset Filters" });

    var noResults = h("div", { "class": "no-results", hidden: "" },
        h("div", { "class": "no-results-icon", text: "\u2708" }),
        noResultsTitle,
        noResultsText,
        noResultsBtn
    );
    flightsSection.appendChild(noResults);

    if (search.invalid) {
        if (search.invalidReason === "date") {
            noResultsTitle.textContent = "Invalid return date";
            noResultsText.textContent = "The return date is earlier than the departure date. Please edit your search and pick a later return date.";
            noResultsBtn.textContent = "Edit Search";
        } else {
            noResultsTitle.textContent = "Please choose a specific place";
            noResultsText.textContent = "Your search matches more than one place. Go back and pick one of the suggestions.";
            noResultsBtn.textContent = "Edit Search";
        }
    }

    function render(animate) {
        if (search.invalid) {
            flights.forEach(function (f) { f.el.classList.add("is-hidden"); });
            noResults.hidden = false;
            if (countText) countText.textContent = "No flights shown. Please edit your search.";
            return;
        }

        var stopsSel = checkedLabels(groups.stops);
        var timeSel = checkedLabels(groups.time);
        var airlineSel = checkedLabels(groups.airlines);
        var maxPrice = priceSlider ? Number(priceSlider.value) : Infinity;

        var visible = flights.filter(function (f) {
            return matchStops(f, stopsSel) &&
                   matchTime(f, timeSel) &&
                   matchAirline(f, airlineSel) &&
                   f.price <= maxPrice;
        });

        var ordered = sortFlights(visible, sortSelect ? sortSelect.value : "");

        flights.forEach(function (f) { f.el.classList.add("is-hidden"); });

        ordered.forEach(function (f) {
            f.el.classList.remove("is-hidden");
            flightsSection.insertBefore(f.el, noResults);

            if (animate && typeof f.el.animate === "function") {
                f.el.animate(
                    [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }],
                    { duration: 250, easing: "ease-out" }
                );
            }
        });

        noResults.hidden = ordered.length !== 0;
        updateCounter(ordered.length);
    }

    function updateCounter(count) {
        if (!countText) return;
        countText.setAttribute("aria-live", "polite");

        var total = flights.length;
        var word = count === 1 ? "flight" : "flights";

        if (count === 0) {
            countText.textContent = "No flights match your filters.";
        } else if (count === total) {
            countText.textContent = "We found " + count + " " + word + " for your journey.";
        } else {
            countText.textContent = "Showing " + count + " of " + total + " flights based on your filters.";
        }
    }

    function resetFilters() {
        $$('.filters input[type="checkbox"]').forEach(function (box) { box.checked = false; });

        if (priceSlider) priceSlider.value = priceSlider.max;
        if (sortSelect) sortSelect.selectedIndex = 0;

        updatePriceLabels();
        render(true);
    }

    if (filtersBox) {
        filtersBox.addEventListener("change", function (e) {
            if (e.target.matches('input[type="checkbox"]')) render(true);
        });
    }

    if (priceSlider) {
        priceSlider.addEventListener("input", function () {
            updatePriceLabels();
            render(false);
        });
    }

    if (sortSelect) {
        sortSelect.addEventListener("change", function () { render(true); });
    }

    if (resetLink) {
        resetLink.addEventListener("click", function (e) {
            e.preventDefault();
            resetFilters();
        });
    }

    noResultsBtn.addEventListener("click", function () {
        if (search.invalid) {
            window.location.href = "ebooking.html" + window.location.search + "#booking";
        } else {
            resetFilters();
        }
    });

    var openModalEl = null;
    var lastFocused = null;

    function tripLabel() {
        if (isRoundTrip) return "Round trip";
        return "One way";
    }

    function generateReference(existing) {
        var letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
        var ref;

        function pick() { return letters.charAt(Math.floor(Math.random() * letters.length)); }

        do {
            ref = pick() + pick() +
                  Math.floor(Math.random() * 10) +
                  Math.floor(Math.random() * 10) +
                  Math.floor(Math.random() * 10) +
                  pick();
        } while (existing.some(function (b) { return b.reference === ref; }));

        return ref;
    }

    function closeModal() {
        if (!openModalEl) return;
        openModalEl.remove();
        openModalEl = null;
        document.body.style.overflow = "";
        document.removeEventListener("keydown", onModalKey);

        if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
    }

    function onModalKey(e) {
        if (!openModalEl) return;

        if (e.key === "Escape") {
            closeModal();
            return;
        }

        if (e.key === "Tab") {
            var focusable = $$("button, a[href], input", openModalEl).filter(function (n) {
                return !n.disabled;
            });
            if (!focusable.length) return;

            var first = focusable[0];
            var last = focusable[focusable.length - 1];

            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        }
    }

    function detailRow(label, value, extraClass) {
        return h("li", extraClass ? { "class": extraClass } : null,
            h("span", { text: label }),
            h("strong", { text: value })
        );
    }

    function arrivalText(flight) {
        if (flight.dayShift === 0) return flight.arrTime;
        return flight.arrTime + " (" + (flight.dayShift > 0 ? "+" : "") + flight.dayShift + " day)";
    }

    function openModal(flight) {
        closeModal();
        lastFocused = document.activeElement;

        var total = flight.price * search.passengers;

        var overlay = h("div", {
            "class": "booking-modal",
            role: "dialog",
            "aria-modal": "true",
            "aria-labelledby": "bm-title"
        });
        var box = h("div", { "class": "booking-modal-box" });
        overlay.appendChild(box);

        var closeBtn = h("button", { type: "button", "class": "bm-close", "aria-label": "Close", text: "\u00D7" });
        closeBtn.addEventListener("click", closeModal);

        var list = h("ul", { "class": "bm-list" },
            detailRow("Flight", flight.airline + " \u00B7 " + flight.number),
            detailRow("From", search.from.city + " (" + search.from.code + ")"),
            detailRow("To", search.to.city + " (" + search.to.code + ")"),
            detailRow("Trip", tripLabel()),
            detailRow("Departure", search.departureText + " \u00B7 " + flight.depTime),
            detailRow("Arrival", arrivalText(flight)),
            detailRow("Duration", flight.durationText + " \u00B7 " + flight.stopsLabel),
            detailRow("Passengers", search.passengers + (search.passengers === 1 ? " Adult" : " Adults")),
            detailRow("Class", CLASS_LABEL[search.travelClass]),
            detailRow("Price per person", formatMoney(flight.price)),
            detailRow("Total", formatMoney(total), "total")
        );

        var input = h("input", {
            type: "text",
            id: "bm-lastname",
            name: "lastname",
            placeholder: "Enter your last name",
            autocomplete: "family-name"
        });
        var error = h("p", { "class": "bm-error", role: "alert" });

        var cancelBtn = h("button", { type: "button", "class": "bm-btn secondary", text: "Cancel" });
        cancelBtn.addEventListener("click", closeModal);

        var confirmBtn = h("button", { type: "submit", "class": "bm-btn", text: "Confirm Booking" });

        var form = h("form", { novalidate: "" },
            h("div", { "class": "bm-field" },
                h("label", { "for": "bm-lastname", text: "Passenger last name" }),
                input
            ),
            error,
            h("div", { "class": "bm-actions" }, cancelBtn, confirmBtn)
        );

        form.addEventListener("submit", function (e) {
            e.preventDefault();

            var lastName = input.value.trim();

            if (lastName.length < 2) {
                error.textContent = "Please enter the passenger's last name.";
                input.focus();
                return;
            }
            if (!/^[A-Za-z\u0600-\u06FF][A-Za-z\u0600-\u06FF\s'\-]*$/.test(lastName)) {
                error.textContent = "The last name can only contain letters, spaces, - and '.";
                input.focus();
                return;
            }

            confirmBooking(flight, lastName, box);
        });

        box.appendChild(closeBtn);
        box.appendChild(h("h3", { id: "bm-title", text: "Confirm Your Flight" }));
        box.appendChild(h("p", { "class": "bm-sub", text: "Please check the details before you confirm." }));
        box.appendChild(list);
        box.appendChild(form);

        overlay.addEventListener("click", function (e) {
            if (e.target === overlay) closeModal();
        });

        document.body.appendChild(overlay);
        document.body.style.overflow = "hidden";
        document.addEventListener("keydown", onModalKey);
        openModalEl = overlay;

        input.focus();
    }

    function confirmBooking(flight, lastName, box) {
        var bookings = store.get(STORAGE_BOOKINGS, []);
        if (!Array.isArray(bookings)) bookings = [];

        var booking = {
            reference: generateReference(bookings),
            lastName: lastName,
            airline: flight.airline,
            flightNumber: flight.number,
            from: { city: search.from.city, code: search.from.code },
            to: { city: search.to.city, code: search.to.code },
            trip: tripLabel(),
            departureDate: search.departureText,
            returnDate: search.returnText,
            departureTime: flight.depTime,
            arrivalTime: arrivalText(flight),
            duration: flight.durationText,
            stops: flight.stopsLabel,
            passengers: search.passengers,
            travelClass: CLASS_LABEL[search.travelClass],
            pricePerPerson: flight.price,
            total: flight.price * search.passengers,
            currency: CURRENCY,
            status: "Confirmed",
            createdAt: new Date().toISOString()
        };

        // ---- Youssef: start (link a changed flight to the old booking) ----
        var changeContext = null;
        try {
            changeContext = JSON.parse(window.sessionStorage.getItem("weboChange"));
        } catch (e) {
            changeContext = null;
        }
        if (changeContext && changeContext.reference) {
            var replacesRef = String(changeContext.reference).toUpperCase();
            var replacesName = String(changeContext.lastName || "").trim().toLowerCase();
            var oldBooking = bookings.find(function (b) {
                return String(b.reference).toUpperCase() === replacesRef &&
                       String(b.lastName).toLowerCase() === replacesName &&
                       b.status === "Confirmed";
            });
            if (oldBooking) {
                oldBooking.status = "Changed";
                oldBooking.replacedBy = booking.reference;
                booking.replaces = oldBooking.reference;
                window.sessionStorage.removeItem("weboChange");
            }
        }
        // ---- Youssef: end ----


        bookings.push(booking);
        var saved = store.set(STORAGE_BOOKINGS, bookings);

        flight.el.classList.add("is-booked");
        var btn = $(".select-btn", flight.el);
        if (btn) {
            btn.textContent = "Booked \u2713";
            btn.classList.add("is-booked");
            btn.setAttribute("aria-disabled", "true");
        }

        box.textContent = "";

        var manageLink = h("a", { "class": "bm-btn", href: "manage-booking.html", text: "Manage Booking" });
        var doneBtn = h("button", { type: "button", "class": "bm-btn secondary", text: "Close" });
        doneBtn.addEventListener("click", closeModal);

        box.appendChild(
            h("div", { "class": "bm-success" },
                h("div", { "class": "bm-check", text: "\u2713" }),
                h("h3", { id: "bm-title", text: "Booking Confirmed" }),
                h("p", { "class": "bm-sub",
                         text: flight.airline + " " + flight.number + " \u00B7 " +
                               search.from.code + " \u2192 " + search.to.code }),
                h("div", { "class": "bm-ref", text: booking.reference }),
                h("p", { "class": "bm-sub",
                         text: saved
                             ? "Keep this reference and the last name (" + lastName +
                               ") to find your booking in Manage Booking."
                             : "Your booking was created but could not be saved in this browser. Please write the reference down." }),
                h("div", { "class": "bm-actions", style: "justify-content:center;" }, doneBtn, manageLink)
            )
        );

        doneBtn.focus();
    }

    flightsSection.addEventListener("click", function (e) {
        var button = e.target.closest ? e.target.closest(".select-btn") : null;
        if (!button) return;

        e.preventDefault();

        if (button.classList.contains("is-booked")) return;

        var card = button.closest(".flight-card");
        var flight = flightByElement.get(card);
        if (!flight) return;

        store.set(STORAGE_SELECTED, {
            airline: flight.airline,
            flightNumber: flight.number,
            from: search.from,
            to: search.to,
            trip: tripLabel(),
            departureDate: search.departureText,
            departureTime: flight.depTime,
            arrivalTime: arrivalText(flight),
            duration: flight.durationText,
            stops: flight.stopsLabel,
            passengers: search.passengers,
            travelClass: CLASS_LABEL[search.travelClass],
            pricePerPerson: flight.price,
            total: flight.price * search.passengers,
            currency: CURRENCY
        });

        openModal(flight);
    });

    setupPriceSlider();
    render(false);
});
