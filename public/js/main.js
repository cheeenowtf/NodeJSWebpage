// Main JS placeholder
console.log('TransitEye client script loaded.');

document.addEventListener('DOMContentLoaded', () => {
    // Password visibility toggle
    const toggle = document.getElementById('togglePassword');
    const passwordInput = document.getElementById('adminPassword');
    const icon = document.getElementById('togglePasswordIcon');

    if (toggle && passwordInput && icon) {
        toggle.addEventListener('click', () => {
            const isVisible = passwordInput.type === 'text';
            passwordInput.type = isVisible ? 'password' : 'text';
            icon.className = isVisible ? 'fas fa-eye' : 'fas fa-eye-slash';
        });
    }

    // Dark mode toggle
    const themeToggle = document.getElementById('themeToggle');
    const themeIcon = document.getElementById('themeToggleIcon');
    const root = document.documentElement;

    const setTheme = (value) => {
        const isDark = value === 'dark';
        root.classList.toggle('dark', isDark);
        themeIcon.className = isDark ? 'fas fa-sun' : 'fas fa-moon';
        localStorage.setItem('theme', value);
    };

    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
        setTheme(savedTheme);
    } else {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        setTheme(prefersDark ? 'dark' : 'light');
    }

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const nextTheme = root.classList.contains('dark') ? 'light' : 'dark';
            setTheme(nextTheme);
        });
    }

    // Ensure travel date is not in the past
    const dateInputs = document.querySelectorAll('input[type="date"][name="date"]');
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const minDate = `${yyyy}-${mm}-${dd}`;
    dateInputs.forEach(input => {
        input.setAttribute('min', minDate);
    });

    // Validate contact input on the booking confirmation page
    const confirmForm = document.getElementById('confirmBookingForm');
    const contactInput = document.getElementById('bookingContact');

    const nameInput = document.getElementById('bookingName');

    if (confirmForm && contactInput && nameInput) {
        confirmForm.addEventListener('submit', (event) => {
            const nameValue = nameInput.value.trim();
            const contactValue = contactInput.value.trim();

            const nameValid = /^[A-Za-zÑñ ]+$/.test(nameValue);
            if (!nameValid) {
                event.preventDefault();
                alert('Name may only contain letters, spaces, and ñ/Ñ.');
                nameInput.focus();
                return;
            }

            const isPhone = /^\d{11}$/.test(contactValue);
            const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactValue);

            if (!isPhone && !isEmail) {
                event.preventDefault();
                alert('Please enter a valid email address or an 11-digit phone number (digits only).');
                contactInput.focus();
            }
        });
    }

    // Confirmation prompts for delete/refund actions
    document.addEventListener('submit', (event) => {
        const form = event.target;
        if (form.matches('form[action*="/delete"]')) {
            if (!confirm('Delete this booking? This cannot be undone.')) {
                event.preventDefault();
            }
        }
        if (form.matches('form[action="/refund"]')) {
            if (!confirm('Request a refund for this booking?')) {
                event.preventDefault();
            }
        }
    });
});
