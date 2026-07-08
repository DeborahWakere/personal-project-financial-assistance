document.getElementById('loginForm').addEventListener('submit', async (event) => {
    event.preventDefault();

    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    try {
        const response = await fetch('http://127.0.0.1:8001/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const result = await response.json();

        if (response.ok) {
            // SUCCESS: Write the dynamic logged-in email directly into the browser memory bank
            localStorage.setItem('loggedInUser', email);

            alert("Login successful! Redirecting to your financial dashboard...");
            window.location.href = 'finance_page.html';
        } else {
            // FIX: Drill down into the specific error message text string instead of printing the whole object
            const errorMessage = result.detail ? (typeof result.detail === 'object' ? JSON.stringify(result.detail) : result.detail) : "Invalid email or password.";
            alert("Login Failed: " + errorMessage);
        }

    } catch (error) {
        console.error("Network issue:", error);
        alert("Could not connect to the backend server. Make sure your FastAPI terminal is running!");
    }
});
