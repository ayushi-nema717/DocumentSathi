
// =====================================
// FAMILY MEMBERS - DOCUMENTSATHI
// =====================================

document.addEventListener("DOMContentLoaded", function () {

    const addButton = document.querySelector(".add-button");
    const membersGrid = document.querySelector(".members-grid");

    if (!addButton || !membersGrid) {
        console.error("Family elements not found!");
        return;
    }

    // Load saved members
    let members = JSON.parse(
        localStorage.getItem("familyMembers") || "[]"
    );

    function displayMembers() {
        membersGrid.innerHTML = "";

        members.forEach((member, index) => {
            const card = document.createElement("div");
            card.className = "member-card";

            card.innerHTML = `
                <div class="member-top">
                    <div class="avatar">👤</div>
                    <div>
                        <h3>${member.name}</h3>
                        <p>${member.relationship}</p>
                    </div>
                </div>

                <button class="delete-member" data-index="${index}">
                    Delete Member
                </button>
            `;

            membersGrid.appendChild(card);
        });
    }

    // Add member button
    addButton.addEventListener("click", function () {

        const name = prompt("Enter family member name:");

        if (!name || !name.trim()) return;

        const relationship = prompt(
            "Enter relationship (Father, Mother, Brother etc.):"
        );

        if (!relationship || !relationship.trim()) return;

        members.push({
            name: name.trim(),
            relationship: relationship.trim()
        });

        localStorage.setItem(
            "familyMembers",
            JSON.stringify(members)
        );

        displayMembers();

        alert("Family member added successfully!");
    });

    // Delete member
    membersGrid.addEventListener("click", function (event) {

        if (event.target.classList.contains("delete-member")) {

            const index = Number(event.target.dataset.index);

            if (confirm("Are you sure you want to delete this member?")) {

                members.splice(index, 1);

                localStorage.setItem(
                    "familyMembers",
                    JSON.stringify(members)
                );

                displayMembers();
            }
        }
    });

});
