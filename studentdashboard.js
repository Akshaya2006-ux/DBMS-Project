document.addEventListener("DOMContentLoaded", async () => {
  const jobList = document.getElementById("jobList");

  try {
    const response = await fetch("/api/jobs");
    const data = await response.json();

    if (data.status === "success" && data.jobs.length > 0) {
      jobList.innerHTML = data.jobs
        .map(
          (job) => `
          <div class="job-card">
            <h3>${job.role}</h3>
            <p><b>Location:</b> ${job.location}</p>
            <p><b>CTC:</b> ₹${job.ctc}</p>
            <p><b>CGPA Criteria:</b> ${job.criteria_cgpa}</p>
            <p><b>Deadline:</b> ${job.deadline}</p>
          </div>
        `
        )
        .join("");
    } else {
      jobList.innerHTML = "<p>No job postings available yet.</p>";
    }
  } catch (error) {
    console.error("Error loading jobs:", error);
    jobList.innerHTML = "<p>Error loading jobs. Please try again later.</p>";
  }
});
