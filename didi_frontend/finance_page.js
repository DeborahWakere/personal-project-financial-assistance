document.addEventListener("DOMContentLoaded", () => {
    const tableBody = document.querySelector("#expenseTable tbody");
    let fixedRowCount = 2;

    const autoFillValues = {
        "Subscription": "15.00",
        "Utility Bill": "85.00"
    };

    tableBody.addEventListener("input", function handleRowTrigger(e) {
        if (!e.target.classList.contains("trigger-input")) return;
        
        if (e.target.value.trim() !== "" && fixedRowCount < 4) {
            fixedRowCount++;
            e.target.classList.remove("trigger-input"); 

            const newRow = document.createElement("tr");
            newRow.innerHTML = `
                <td>
                    <select class="dropdown-trigger">
                        <option value="" disabled selected>Select expense...</option>
                        <option value="Subscription">Subscription</option>
                        <option value="Utility Bill">Utility Bill</option>
                    </select>
                </td>
                <td><input type="number" placeholder="$0.00" class="auto-filled" readonly></td>
            `;
            tableBody.appendChild(newRow);
        }
    });

    tableBody.addEventListener("change", (e) => {
        if (e.target.classList.contains("dropdown-trigger")) {
            const selectedValue = e.target.value;
            const targetInput = e.target.closest("tr").querySelector(".auto-filled");
            
            if (autoFillValues[selectedValue]) {
                targetInput.value = autoFillValues[selectedValue];
            }

            if (fixedRowCount === 3) {
                fixedRowCount++;
                const finalRow = document.createElement("tr");
                finalRow.innerHTML = `
                    <td>
                        <select class="dropdown-trigger">
                            <option value="" disabled selected>Select expense...</option>
                            <option value="Subscription">Subscription</option>
                            <option value="Utility Bill">Utility Bill</option>
                        </select>
                    </td>
                    <td><input type="number" placeholder="$0.00" class="auto-filled" readonly></td>
                `;
                tableBody.appendChild(finalRow);
            }
        }
    });
});


// ==========================================
// PART 2: Database Saving Logic (Fixed for Your HTML)
// ==========================================

const saveBudgetBtn = document.querySelector('button[type="submit"]');

if (saveBudgetBtn) {
    saveBudgetBtn.addEventListener('click', async (event) => {
        event.preventDefault();

        const salaryRadio = document.getElementById('salaryRadio');
        const otherRadio = document.getElementById('otherRadio');
        
        let incomeType = 'salary';
        if (otherRadio && otherRadio.checked) {
            incomeType = 'other';
        } else if (salaryRadio && salaryRadio.checked) {
            incomeType = 'salary';
        }

        const incomeInput = document.getElementById('income');
        const incomeAmount = incomeInput ? parseFloat(incomeInput.value.replace(/[^0-9.]/g, '')) : 0; 

        // Pull the email that was saved during signup straight out of browser memory
        const userEmail = localStorage.getItem('loggedInUser'); 

        // If the user tries to visit this page without signing up, block them
        if (!userEmail) {
            alert("Security Error: No active account found. Please sign up first!");
            window.location.href = 'sign_up.html';
            return;
        }


        const expenseItems = [];
        const tableRows = document.querySelectorAll("#expenseTable tbody tr");

        tableRows.forEach(row => {
            const typeInput = row.cells[0].querySelector('input, select');
            const amountInput = row.cells[1].querySelector('input[type="number"]');

            if (typeInput && amountInput) {
                const expenseType = typeInput.value.trim();
                const amount = parseFloat(amountInput.value);

                if (expenseType !== "" && !isNaN(amount) && amount > 0) {
                    expenseItems.push({
                        expense_type: expenseType,
                        amount: amount
                    });
                }
            }
        });

        if (expenseItems.length === 0 && incomeAmount === 0) {
            alert("Please enter income or fill out at least one expense row!");
            return;
        }

        try {
            const response = await fetch('http://127.0.0.1:8001/save_budget', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_email: userEmail,
                    income_type: incomeType,
                    income_amount: incomeAmount,
                    expenses: expenseItems
                })
            });

            const result = await response.json();

            if (response.ok) {
                const alertBox = document.createElement('div');
                alertBox.innerText = "🎉 " + result.message;

                Object.assign(alertBox.style, {
                    position: 'fixed',
                    top: '20px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    backgroundColor: '#1a237e', 
                    color: 'white',
                    padding: '15px 30px',
                    borderRadius: '8px',
                    fontWeight: 'bold',
                    boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
                    zIndex: '10000',
                    transition: 'all 0.5s ease',
                    fontSize: '16px'
                });

                document.body.appendChild(alertBox);

                setTimeout(() => {
                    alertBox.style.opacity = '0';
                    alertBox.style.top = '10px';
                    setTimeout(() => alertBox.remove(), 500);
                }, 3000);

                if(incomeInput) incomeInput.value = '';
                if(salaryRadio) salaryRadio.checked = false;
                if(otherRadio) otherRadio.checked = false;
                tableRows.forEach(row => {
                    const inputs = row.querySelectorAll('input');
                    inputs.forEach(input => input.value = '');
                });
                
            } else {

                alert("Error: " + (result.detail || "Could not save data"));
            }
        } catch (error) {
            console.error("Submission failed:", error);
            alert("Could not connect to the backend server. Make sure it is running in your terminal!");
        }
    });
}
