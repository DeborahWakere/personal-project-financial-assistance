document.getElementById('signupForm').addEventListener('submit', async (event) => {
    event.preventDefault(); 

    const fullname = document.getElementById('fullName').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if (!fullname || !email || !password) {
        alert("Error: All fields are required!");
        return;
    }

   const atIndex = email.indexOf('@');

        if (atIndex < 2) {
            alert("Error: Invalid email format! It must contain at least 2 letters before the '@' symbol.");
            return;
        }

    try {
        const response = await fetch('http://127.0.0.1:8001/sign_up', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ fullname, email, password })
        });

        const result = await response.json();

        if (response.ok) {
            const emailInput = document.getElementById('email') || document.querySelector('input[type="email"]');
            const emailValue = emailInput ? emailInput.value.trim() : '';
                        
            localStorage.setItem('loggedInUser', emailValue);


            alert("Account created successfully! Redirecting to your dashboard...");

            setTimeout(() => {
                window.location.href = 'finance_page.html'; 
            }, 2500);

            document.getElementById('signupForm').reset();
        }
        else {
            alert("Registration Failed: " + (result.detail || "Something went wrong.")); 
        }
    } catch (error) {
        console.error("Network error details:", error);
        alert("Could not connect to the database server. Make sure your terminal is running!");
    }
});
