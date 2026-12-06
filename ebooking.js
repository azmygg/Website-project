
//E-Booking Page JavaScript

document.addEventListener("DOMContentLoaded", function () {

    const bookingForm = document.querySelector('.booking form');

    if (!bookingForm) {
        return;
    }

    const tripOptions = document.querySelectorAll('input[name="trip"]');
    const fromInput = bookingForm.querySelector('input[name="from"]');
    const toInput = bookingForm.querySelector('input[name="to"]');
    const departureInput = bookingForm.querySelector('input[name="departure"]');
    const returnInput = bookingForm.querySelector('input[name="return"]');
    const cityInputs = bookingForm.querySelectorAll('[data-city-input]');

    // ---- Youssef: start (prefill the search form from the URL, used by Change Flight and Edit search) ----
    (function prefillFromUrl() {
        const p = new URLSearchParams(window.location.search);
        if (!p.has("from") && !p.has("to")) {
            // Fresh start (no search values in the URL): forget any unfinished change.
            window.sessionStorage.removeItem("weboChange");
            return;
        }

        const tripRadio = bookingForm.querySelector('input[name="trip"][value="' + p.get("trip") + '"]');
        if (tripRadio) {
            tripRadio.checked = true;
            tripRadio.dispatchEvent(new Event("change", { bubbles: true }));
        }

        if (p.has("from")) fromInput.value = p.get("from");
        if (p.has("to")) toInput.value = p.get("to");
        if (p.has("departure")) departureInput.value = p.get("departure");
        if (p.has("return")) returnInput.value = p.get("return");

        const passengers = bookingForm.querySelector('select[name="passengers"]');
        if (passengers && p.has("passengers")) passengers.value = p.get("passengers");

        const travelClass = bookingForm.querySelector('select[name="class"]');
        if (travelClass && p.has("class")) travelClass.value = p.get("class");
    })();
    // ---- Youssef: end ----

    const cities = [
        "Alexandria, Egypt",
        "Cairo, Egypt",
        "London, United Kingdom",
        "Paris, France",
        "Rome, Italy",
        "Istanbul, Turkey",
        "Dubai, United Arab Emirates",
        "Abu Dhabi, United Arab Emirates",
        "Jeddah, Saudi Arabia",
        "Riyadh, Saudi Arabia",
        "Doha, Qatar",
        "Amsterdam, Netherlands",
        "Madrid, Spain",
        "Barcelona, Spain",
        "New York, United States",
        "Los Angeles, United States",
        "Toronto, Canada",
        "Tokyo, Japan",
        "Singapore",
        "Malé, Maldives"
    ];

    // Get today's date
    const today = new Date();

    const localToday = new Date(
        today.getTime() - today.getTimezoneOffset() * 60000
    ).toISOString().split("T")[0];

    departureInput.min = localToday;
    returnInput.min = localToday;

    // Handle trip type selection
    function updateTripType() {

        const selectedTrip = bookingForm.querySelector(
            'input[name="trip"]:checked'
        ).value;

        const returnContainer = returnInput.closest('.form-grid > div');

        if (selectedTrip === "oneway") {

            returnInput.required = false;
            returnInput.disabled = true;
            returnInput.value = "";

            returnContainer.style.display = "none";

        } else {

            returnInput.disabled = false;
            returnInput.required = selectedTrip === "round";

            returnContainer.style.display = "flex";
        }
    }

    tripOptions.forEach(function (option) {
        option.addEventListener("change", updateTripType);
    });

    updateTripType();

    // Validate departure and return dates
    departureInput.addEventListener("change", function () {

        returnInput.min = departureInput.value || localToday;

        if (
            returnInput.value &&
            returnInput.value < departureInput.value
        ) {
            returnInput.value = "";
        }
    });

    // City autocomplete functionality
    cityInputs.forEach(function (input) {

        const suggestionsList =
            input.parentElement.querySelector('.city-suggestions');

        function closeSuggestions() {
            suggestionsList.classList.remove("show");
            suggestionsList.innerHTML = "";
        }

        input.addEventListener("input", function () {

            const searchText = input.value.trim().toLowerCase();

            suggestionsList.innerHTML = "";

            if (searchText.length === 0) {
                closeSuggestions();
                return;
            }

            const matchingCities = cities.filter(function (city) {
                return city.toLowerCase().includes(searchText);
            });

            matchingCities.forEach(function (city) {

                const item = document.createElement("li");

                item.textContent = city;

                item.addEventListener("click", function () {

                    input.value = city;

                    closeSuggestions();

                    input.focus();
                });

                suggestionsList.appendChild(item);
            });

            if (matchingCities.length > 0) {
                suggestionsList.classList.add("show");
            } else {
                closeSuggestions();
            }
        });

        // Keyboard controls
        input.addEventListener("keydown", function (event) {

            if (event.key === "Escape") {
                closeSuggestions();
            }

            if (
                event.key === "Enter" &&
                suggestionsList.classList.contains("show")
            ) {

                const firstSuggestion =
                    suggestionsList.querySelector("li");

                if (firstSuggestion) {
                    event.preventDefault();
                    firstSuggestion.click();
                }
            }
        });

        input.addEventListener("blur", function () {
            setTimeout(closeSuggestions, 150);
        });
    });

    // Form submission and validation
    bookingForm.addEventListener("submit", function (event) {

        const selectedTrip = bookingForm.querySelector(
            'input[name="trip"]:checked'
        ).value;

        if (selectedTrip === "multi") {

            event.preventDefault();

            alert(
                "Multi-city booking is not available yet. Please select Round Trip or One Way."
            );

            return;
        }

        if (
            fromInput.value.trim().toLowerCase() ===
            toInput.value.trim().toLowerCase()
        ) {

            event.preventDefault();

            alert(
                "Departure and destination cities must be different."
            );

            toInput.focus();

            return;
        }

        if (departureInput.value < localToday) {

            event.preventDefault();

            alert("Departure date cannot be in the past.");

            departureInput.focus();

            return;
        }

        if (
            selectedTrip === "round" &&
            returnInput.value < departureInput.value
        ) {

            event.preventDefault();

            alert(
                "Return date must be on or after the departure date."
            );

            returnInput.focus();
        }

    });

});
