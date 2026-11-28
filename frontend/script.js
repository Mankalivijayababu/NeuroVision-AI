/* =========================================================
   NEUROVISION AI - FRONTEND SCRIPT
   MRI Classification + Explainability + Educational Reports
========================================================= */

const API_BASE = "https://neurovision-ai-backend-bwz8.onrender.com";

let selectedModel = null;
let selectedImage = null;
let latestResult = null;


/* =========================================================
   DOM ELEMENTS
========================================================= */

const imageInput = document.getElementById("imageInput");
const imagePreview = document.getElementById("imagePreview");
const uploadContent = document.getElementById("uploadContent");
const uploadBox = document.getElementById("uploadBox");
const predictButton = document.getElementById("predictButton");
const loading = document.getElementById("loading");
const resultsSection = document.getElementById("resultsSection");

const predictionElement = document.getElementById("prediction");
const confidenceElement = document.getElementById("confidence");
const secondPredictionElement = document.getElementById("secondPrediction");
const marginElement = document.getElementById("margin");
const probabilitiesElement = document.getElementById("probabilities");
const heatmapImage = document.getElementById("heatmapImage");

const explainabilityContent =
    document.getElementById("explainabilityContent");

const explainabilityPrediction =
    document.getElementById("explainabilityPrediction");

const reportContent =
    document.getElementById("reportContent");

const selectedModelText =
    document.getElementById("selectedModelText");

const mriScanContainer =
    document.getElementById("mriScanContainer");

const scanOverlay =
    document.getElementById("scanOverlay");

const scanProgressContainer =
    document.getElementById("scanProgressContainer");

const scanProgressBar =
    document.getElementById("scanProgressBar");

const scanProgressPercent =
    document.getElementById("scanProgressPercent");

const scanStatusText =
    document.getElementById("scanStatusText");

const scanCompletion =
    document.getElementById("scanCompletion");

const scanStatus =
    document.getElementById("scanStatus");


/* =========================================================
   NAVIGATION
========================================================= */

document.querySelectorAll(".nav-link").forEach(link => {

    link.addEventListener("click", function (event) {

        event.preventDefault();

        const sectionId = this.dataset.section;

        if (!sectionId) return;

        showSection(sectionId);

    });

});


function showSection(sectionId) {

    document.querySelectorAll(".page-section").forEach(section => {

        section.classList.remove("active-section");

    });


    document.querySelectorAll(".nav-link").forEach(link => {

        link.classList.remove("active");

    });


    const targetSection = document.getElementById(sectionId);

    if (targetSection) {

        targetSection.classList.add("active-section");

    }


    const activeLink = document.querySelector(
        `.nav-link[data-section="${sectionId}"]`
    );

    if (activeLink) {

        activeLink.classList.add("active");

    }

}


/* =========================================================
   MODEL SELECTION
========================================================= */

function selectModel(model) {

    selectedModel = model;

    selectedImage = null;

    latestResult = null;


    if (model === "brain-tumor") {

        selectedModelText.textContent =
            "Selected model: Brain Tumor Classification";

    }

    else if (model === "alzheimer") {

        selectedModelText.textContent =
            "Selected model: Alzheimer's Classification";

    }


    resetInterface();

    showSection("analysisSection");

}


window.selectModel = selectModel;


/* =========================================================
   RESET INTERFACE
========================================================= */

function resetInterface() {

    if (imageInput) {

        imageInput.value = "";

    }


    if (imagePreview) {

        imagePreview.removeAttribute("src");

        imagePreview.style.display = "none";

    }


    if (uploadContent) {

        uploadContent.style.display = "";

    }


    if (mriScanContainer) {

        mriScanContainer.classList.remove("active");

    }


    if (scanOverlay) {

        scanOverlay.classList.remove("scanning");

    }


    if (scanProgressContainer) {

        scanProgressContainer.style.display = "none";

    }


    if (scanCompletion) {

        scanCompletion.style.display = "none";

    }


    if (scanProgressBar) {

        scanProgressBar.style.width = "0%";

    }


    if (scanProgressPercent) {

        scanProgressPercent.textContent = "0%";

    }


    if (scanStatusText) {

        scanStatusText.textContent = "Image ready";

    }


    if (predictButton) {

        predictButton.disabled = true;

        predictButton.textContent = "Run AI Analysis";

    }


    if (loading) {

        loading.style.display = "none";

    }


    if (resultsSection) {

        resultsSection.style.display = "none";

    }


}


/* =========================================================
   IMAGE UPLOAD
========================================================= */

imageInput.addEventListener("change", function () {

    const file = this.files[0];

    if (!file) return;


    if (!selectedModel) {

        alert("Please select an AI model first.");

        this.value = "";

        return;

    }


    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/jpg"
    ];


    if (!allowedTypes.includes(file.type)) {

        alert("Please upload a JPG, JPEG or PNG image.");

        this.value = "";

        return;

    }


    if (file.size > 15 * 1024 * 1024) {

        alert("Image size must be below 15 MB.");

        this.value = "";

        return;

    }


    selectedImage = file;


    const reader = new FileReader();


    reader.onload = function (event) {

        imagePreview.src = event.target.result;

        imagePreview.style.display = "block";


        if (uploadContent) {

            uploadContent.style.display = "none";

        }


        if (mriScanContainer) {

            mriScanContainer.classList.add("active");

        }


        if (scanOverlay) {

            scanOverlay.classList.remove("scanning");

        }


        if (scanProgressContainer) {

            scanProgressContainer.style.display = "none";

        }


        if (scanCompletion) {

            scanCompletion.style.display = "block";

        }


        if (scanStatusText) {

            scanStatusText.textContent = "Image ready for analysis";

        }


        if (predictButton) {

            predictButton.disabled = false;

            predictButton.textContent = "Run AI Analysis";

        }

    };


    reader.readAsDataURL(file);

});


function animateScanProgress() {

    let progress = 10;

    if (scanProgressContainer) {
        scanProgressContainer.style.display = "block";
    }

    if (scanProgressBar) {
        scanProgressBar.style.width = progress + "%";
    }

    if (scanProgressPercent) {
        scanProgressPercent.textContent = progress + "%";
    }

    if (scanStatusText) {
        scanStatusText.textContent = "Preparing MRI analysis...";
    }

    const interval = setInterval(() => {

        if (progress >= 90) {
            clearInterval(interval);
            return;
        }

        progress += Math.random() * 7 + 2;

        progress = Math.min(progress, 90);

        if (scanProgressBar) {
            scanProgressBar.style.width = progress + "%";
        }

        if (scanProgressPercent) {
            scanProgressPercent.textContent =
                Math.round(progress) + "%";
        }

        if (scanStatusText) {

            if (progress < 30) {
                scanStatusText.textContent =
                    "Preparing MRI image...";
            }

            else if (progress < 60) {
                scanStatusText.textContent =
                    "Extracting visual features...";
            }

            else {
                scanStatusText.textContent =
                    "Analyzing image with AI...";
            }

        }

    }, 450);

    return interval;
}
/* =========================================================
   PREDICTION
========================================================= */

predictButton.addEventListener("click", async function () {

    if (!selectedImage || !selectedModel) {

        alert("Please select a model and upload an MRI image.");

        return;

    }


    predictButton.disabled = true;

    loading.style.display = "block";

    resultsSection.style.display = "none";


    if (scanCompletion) {

        scanCompletion.style.display = "none";

    }


    if (scanProgressContainer) {

        scanProgressContainer.style.display = "block";

    }


    if (scanOverlay) {

        scanOverlay.classList.add("scanning");

    }


    if (scanStatusText) {

        scanStatusText.textContent =
            "Submitting image for model analysis...";

    }


    if (scanStatus) {

        scanStatus.classList.add("processing");

    }


    if (scanProgressBar) {

        scanProgressBar.style.width = "20%";

    }


    if (scanProgressPercent) {

        scanProgressPercent.textContent = "20%";

    }


    try {

        const endpoint = selectedModel === "brain-tumor"
            ? `${API_BASE}/predict/brain-tumor`
            : `${API_BASE}/predict/alzheimer`;


        const formData = new FormData();

        formData.append("file", selectedImage);


        if (scanProgressBar) {

            scanProgressBar.style.width = "50%";

        }


        if (scanProgressPercent) {

            scanProgressPercent.textContent = "50%";

        }


        if (scanStatusText) {

            scanStatusText.textContent =
                "Running model inference...";

        }


        const token = localStorage.getItem("neurovision_token");

        if (!token) {
            alert("Your session has expired. Please log in again.");
            window.location.href = "login.html";
            throw new Error("Authentication token missing.");
        }

        const response = await fetch(endpoint, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${token}`
            },
            body: formData
        });

        if (response.status === 401 || response.status === 403) {
            localStorage.removeItem("neurovision_token");
            localStorage.removeItem("neurovision_user");

            alert("Session expired. Please log in again.");
            window.location.href = "login.html";

            throw new Error("Authentication failed.");
        }


        if (!response.ok) {

            let errorMessage = "Prediction request failed.";

            try {

                const errorData = await response.json();

                errorMessage =
                    errorData.detail || errorMessage;

            }

            catch (e) {

                // Keep the generic message.

            }


            throw new Error(errorMessage);

        }


        const data = await response.json();


        if (scanProgressBar) {

            scanProgressBar.style.width = "100%";

        }


        if (scanProgressPercent) {

            scanProgressPercent.textContent = "100%";

        }


        if (scanStatusText) {

            scanStatusText.textContent =
                "Analysis request completed";

        }


        if (scanOverlay) {

            scanOverlay.classList.remove("scanning");

        }


        if (scanCompletion) {

            scanCompletion.style.display = "block";

        }


        if (scanStatus) {

            scanStatus.classList.remove("processing");

        }


        latestResult = data;


        displayResults(data);

        updateExplainability(data);

        updateReport(data);


        resultsSection.style.display = "block";


        showSection("analysisSection");


    }

    catch (error) {

        console.error("Prediction error:", error);

        alert(
            "Analysis failed: " +
            error.message
        );


        if (scanStatusText) {

            scanStatusText.textContent =
                "Analysis failed";

        }


        if (scanOverlay) {

            scanOverlay.classList.remove("scanning");

        }

    }

    finally {

        loading.style.display = "none";

        predictButton.disabled = false;

        if (scanStatus) {

            scanStatus.classList.remove("processing");

        }

    }

});


/* =========================================================
   FORMAT HELPERS
========================================================= */

function formatPercentage(value) {

    if (value === undefined || value === null) {

        return "N/A";

    }


    let number = Number(value);


    if (!Number.isFinite(number)) {

        return "N/A";

    }


    if (number >= 0 && number <= 1) {

        number = number * 100;

    }


    return number.toFixed(2) + "%";

}


function formatLabel(label) {

    if (!label) return "Unknown";


    const mapping = {

        "notumor": "No Tumor",

        "no_tumor": "No Tumor",

        "no tumor": "No Tumor",

        "AD": "Alzheimer's Disease (AD)",

        "CN": "Cognitively Normal (CN)",

        "MCI": "Mild Cognitive Impairment (MCI)",

        "Very_Mild_Demented": "MCI",

        "Non_Demented": "CN",

        "Mild_Demented": "AD",

        "Moderate_Demented": "AD"

    };


    return mapping[label] || label.replace(/_/g, " ");

}


function escapeHTML(value) {

    return String(value ?? "")

        .replace(/&/g, "&amp;")

        .replace(/</g, "&lt;")

        .replace(/>/g, "&gt;")

        .replace(/"/g, "&quot;")

        .replace(/'/g, "&#039;");

}


function getModelName() {

    return selectedModel === "brain-tumor"

        ? "Brain Tumor Classification Model"

        : "Alzheimer's Classification Model";

}


/* =========================================================
   DISPLAY MAIN RESULTS
========================================================= */

function displayResults(data) {

    predictionElement.textContent =
        formatLabel(data.predicted_class);


    confidenceElement.textContent =
        formatPercentage(data.confidence);


    secondPredictionElement.textContent =
        formatLabel(data.second_prediction);


    marginElement.textContent =
        formatPercentage(data.top_two_margin);


    displayProbabilities(data.probabilities);


    if (data.heatmap_base64) {

        let imageData = data.heatmap_base64;


        if (!imageData.startsWith("data:image")) {

            imageData =
                "data:image/png;base64," + imageData;

        }


        heatmapImage.src = imageData;

        heatmapImage.style.display = "block";

    }

    else {

        heatmapImage.style.display = "none";

    }

}


/* =========================================================
   PROBABILITY DISPLAY
========================================================= */

function displayProbabilities(probabilities) {

    probabilitiesElement.innerHTML = "";


    if (!probabilities ||
        typeof probabilities !== "object") {

        probabilitiesElement.innerHTML =
            "<p>Probability information unavailable.</p>";

        return;

    }


    Object.entries(probabilities).forEach(([label, value]) => {

        let numericValue = Number(value);


        if (!Number.isFinite(numericValue)) {

            return;

        }


        if (numericValue >= 0 &&
            numericValue <= 1) {

            numericValue *= 100;

        }


        const safeWidth = Math.min(
            Math.max(numericValue, 0),
            100
        );


        const row = document.createElement("div");

        row.className = "probability-row";


        row.innerHTML = `

            <div class="probability-label">

                <span>${escapeHTML(formatLabel(label))}</span>

                <span>${numericValue.toFixed(2)}%</span>

            </div>

            <div class="probability-track">

                <div class="probability-fill"
                     style="width:${safeWidth}%">
                </div>

            </div>

        `;


        probabilitiesElement.appendChild(row);

    });

}
/* =========================================================
   EXPLAINABILITY PAGE
========================================================= */

function updateExplainability(data) {

    const predictedClass =
        formatLabel(data.predicted_class);


    let heatmapHTML = "";


    if (data.heatmap_base64) {

        let imageData = data.heatmap_base64;


        if (!imageData.startsWith("data:image")) {

            imageData =
                "data:image/png;base64," + imageData;

        }


        heatmapHTML = `

            <div class="explainability-image-container">

                <img
                    src="${imageData}"
                    alt="Gradient-based attribution overlay"
                    class="explainability-image"
                >

            </div>

        `;

    }


    explainabilityContent.innerHTML = `

        <div class="explainability-summary">

            <h3>Attribution Visualization</h3>

            ${heatmapHTML}


            <p>

                The visualization is a gradient-based
                attribution representation associated with
                the model output. It may indicate image
                regions that influence the prediction.

                It is not a validated tumor segmentation
                or clinical lesion localization result.

            </p>

        </div>

    `;


    explainabilityPrediction.innerHTML = `

        <div class="report-summary">

            <h3>Model Output</h3>

            <div class="report-metric-grid">

                <div class="report-metric">

                    <span>Model</span>

                    <strong>
                        ${escapeHTML(getModelName())}
                    </strong>

                </div>


                <div class="report-metric">

                    <span>Predicted Class</span>

                    <strong>
                        ${escapeHTML(predictedClass)}
                    </strong>

                </div>


                <div class="report-metric">

                    <span>Confidence Score</span>

                    <strong>
                        ${formatPercentage(data.confidence)}
                    </strong>

                </div>


                <div class="report-metric">

                    <span>Second Prediction</span>

                    <strong>
                        ${escapeHTML(
                            formatLabel(data.second_prediction)
                        )}
                    </strong>

                </div>


                <div class="report-metric">

                    <span>Top-two Margin</span>

                    <strong>
                        ${formatPercentage(data.top_two_margin)}
                    </strong>

                </div>

            </div>

        </div>

    `;

}


/* =========================================================
   EDUCATIONAL REPORT DATABASE
========================================================= */

const reportDatabase = {


    /* ==============================
       GLIOMA
    ============================== */

    "glioma": {

        title: "Glioma",

        overview: `Gliomas are a group of tumors that arise
        from glial cells or related supporting cells of the
        central nervous system. Gliomas vary substantially
        in their biological behaviour, grade, molecular
        characteristics and clinical course. A classification
        label alone cannot establish the type or grade of a
        glioma.`,

        anatomy: `Gliomas may arise in different regions of
        the brain. Their location, size, biological
        characteristics and involvement of surrounding
        structures can influence clinical presentation.`,

        symptoms: `Possible symptoms vary according to
        location and may include headaches, seizures,
        changes in neurological function, difficulty with
        movement, speech, vision or cognition. Some people
        may have few or no symptoms initially.`,

        evaluation: `Clinical assessment may involve
        neurological examination, MRI interpretation by
        radiology specialists, additional imaging when
        indicated and, when appropriate, tissue examination
        and molecular testing. The specific workup depends
        on clinical circumstances.`,

        management: `Management depends on tumor type,
        grade, location, molecular features and the
        individual's overall condition. Specialist options
        may include surgery, radiation therapy,
        chemotherapy or other selected treatments.
        Appropriate care is determined by a specialist team.`

    },


    /* ==============================
       MENINGIOMA
    ============================== */

    "meningioma": {

        title: "Meningioma",

        overview: `Meningiomas are tumors that arise from
        cells associated with the meninges, the membranes
        surrounding the brain and spinal cord. Many
        meningiomas grow slowly, but their clinical
        significance varies depending on location, size,
        growth and other characteristics.`,

        anatomy: `Meningiomas commonly arise from structures
        associated with the meninges. Depending on their
        location, they may affect nearby brain tissue,
        cranial nerves, blood vessels or other structures.`,

        symptoms: `Possible symptoms may include headaches,
        seizures, changes in vision, hearing, sensation,
        movement or cognitive function. Some meningiomas
        may be discovered incidentally without symptoms.`,

        evaluation: `Evaluation generally involves clinical
        assessment and medical imaging. MRI findings may
        help specialists assess location and characteristics.
        Further assessment or monitoring may be recommended
        depending on the clinical situation.`,

        management: `Management may include observation
        with periodic imaging, surgery or radiation-based
        treatment in selected cases. Decisions depend on
        clinical findings, growth, location, symptoms and
        specialist assessment.`

    },


    /* ==============================
       PITUITARY
    ============================== */

    "pituitary": {

        title: "Pituitary Region Classification",

        overview: `The pituitary gland is a small endocrine
        gland located at the base of the brain. Tumors in
        the pituitary region are often pituitary adenomas,
        although other lesions can occur in this area.
        This AI classification label does not establish
        that a pituitary tumor is present.`,

        anatomy: `The pituitary gland lies within the sella
        turcica beneath the brain and is connected to the
        hypothalamus. Its proximity to the optic pathways
        and other structures is clinically important when
        evaluating lesions in this region.`,

        symptoms: `Depending on the underlying condition,
        symptoms may involve hormonal changes, headaches,
        visual disturbances or other effects. Some pituitary
        lesions may be asymptomatic and detected during
        imaging performed for another reason.`,

        evaluation: `Clinical evaluation may include MRI
        assessment, hormonal blood testing, visual field
        assessment and consultation with endocrinology,
        neurosurgery or other specialists when indicated.`,

        management: `Management varies according to the
        lesion type, hormonal activity, size, symptoms
        and clinical circumstances. Options may include
        observation, medical treatment, surgery or selected
        radiation-based approaches. Decisions require
        appropriate medical evaluation.`

    },


    /* ==============================
       NO TUMOR
    ============================== */

    "notumor": {

        title: "No Tumor Classification",

        overview: `The model assigned the uploaded image
        to its No Tumor dataset category. This means the
        image was classified into the dataset category
        labelled No Tumor by the trained model. It does
        not establish that the brain is completely normal
        or that all abnormalities are absent.`,

        anatomy: `The brain contains multiple anatomical
        structures, including the cerebral hemispheres,
        cerebellum, brainstem and ventricular system.
        This classification does not independently assess
        each anatomical structure.`,

        symptoms: `Symptoms cannot be determined from
        this classification alone. Clinical symptoms
        depend on a person's medical history and
        examination and are not assessed by this
        experimental classification output.`,

        evaluation: `A brain MRI should be interpreted
        using the complete imaging study, clinical
        history and appropriate radiological assessment.
        If symptoms or concerns exist, professional
        medical evaluation remains important.`,

        management: `No treatment recommendation can be
        made based on this AI label alone. Management
        depends on clinical symptoms, medical history
        and the complete radiological interpretation.`

    },


    /* ==============================
       ALZHEIMER'S DISEASE
    ============================== */

    "ad": {

        title: "AD Dataset Classification",

        overview: `The AD category represents the
        Alzheimer's Disease class used in this research
        dataset and model. Alzheimer's disease is a
        progressive neurological condition associated
        with changes in cognition and brain function.
        A dataset classification does not establish
        a clinical diagnosis of Alzheimer's disease.`,

        anatomy: `Alzheimer's disease can be associated
        with changes in brain regions involved in
        memory, learning and other cognitive functions.
        MRI findings may vary and are not specific
        enough to establish a diagnosis on their own.`,

        symptoms: `Clinical symptoms may include changes
        in memory, thinking, language, judgement and
        daily functioning. Symptoms, progression and
        presentation vary among individuals.`,

        evaluation: `Clinical assessment may involve
        medical history, cognitive and functional
        assessments, neurological examination,
        laboratory investigations and brain imaging.
        Evaluation is conducted by qualified
        healthcare professionals.`,

        management: `Management may involve clinical
        follow-up, supportive care, lifestyle and
        safety planning, caregiver support and selected
        treatments according to clinical assessment.
        A model classification alone cannot determine
        treatment.`

    },


    /* ==============================
       MCI
    ============================== */

    "mci": {

        title: "Mild Cognitive Impairment Dataset Classification",

        overview: `Mild Cognitive Impairment (MCI) is a
        clinical concept involving cognitive changes
        greater than expected for age in some
        circumstances, while independence in everyday
        activities may largely be maintained.
        MCI does not necessarily progress to dementia.
        In this research model, MCI is a dataset label
        and not a clinical diagnosis.`,

        anatomy: `Cognitive functions involve multiple
        brain networks and structures. MRI appearances
        can vary among people with MCI and are not
        sufficient by themselves to establish this
        clinical condition.`,

        symptoms: `Possible cognitive changes may
        involve memory, attention, language or other
        cognitive domains. The nature and degree of
        symptoms vary considerably among individuals.`,

        evaluation: `Evaluation may include cognitive
        testing, medical history, assessment of
        daily activities, neurological examination,
        laboratory testing and imaging when
        clinically appropriate.`,

        management: `Management may involve monitoring,
        addressing potentially contributing medical
        factors, supporting healthy habits and
        appropriate follow-up. Clinical care should
        be individualised.`

    },
        /* ==============================
       CN
    ============================== */

    "cn": {

        title: "Cognitively Normal Dataset Classification",

        overview: `CN represents the Cognitively Normal
        dataset category used in the research model.
        It is a dataset classification label and does
        not represent a comprehensive assessment of
        an individual's cognitive health.`,

        anatomy: `The model was trained using MRI images
        associated with this dataset category. It does
        not independently evaluate every brain
        structure or measure cognitive function.`,

        symptoms: `This category does not determine
        whether an individual has symptoms or
        cognitive concerns. Cognitive function
        requires appropriate clinical assessment
        when relevant.`,

        evaluation: `Clinical cognitive assessment,
        history, examination and additional testing
        may be considered when concerns about
        cognition exist. MRI classification alone
        cannot determine cognitive health.`,

        management: `No medical recommendation can
        be made from the CN model classification.
        General health and cognitive concerns
        should be discussed with qualified
        healthcare professionals.`

    }

};


/* =========================================================
   CLASS MATCHING
========================================================= */

function getReportKey(predictedClass) {

    const label = String(predictedClass || "")

        .trim()

        .toLowerCase()

        .replace(/[\s_-]+/g, "");


    const mapping = {

        "glioma": "glioma",

        "meningioma": "meningioma",

        "pituitary": "pituitary",

        "pituitarytumor": "pituitary",

        "pituitaryadenoma": "pituitary",

        "notumor": "notumor",

        "no tumor": "notumor",

        "ad": "ad",

        "alzheimers": "ad",

        "alzheimersdisease": "ad",

        "milddemented": "ad",

        "moderatedemented": "ad",

        "cn": "cn",

        "nondemented": "cn",

        "mci": "mci",

        "verymilddemented": "mci"

    };


    return mapping[label] || null;

}


/* =========================================================
   DISEASE-SPECIFIC EDUCATIONAL REPORT
========================================================= */

function updateReport(data) {

    const predictedClass =
        data.predicted_class;


    const reportKey =
        getReportKey(predictedClass);


    const report =
        reportDatabase[reportKey];


    if (!report) {

        reportContent.innerHTML = `

            <div class="report-summary">

                <h3>Prediction Information</h3>

                <p>
                    The model classified the image as:
                    <strong>
                        ${escapeHTML(formatLabel(predictedClass))}
                    </strong>
                </p>

                <p>
                    A disease-specific educational report
                    is not currently available for this
                    classification label.
                </p>

            </div>

        `;

        return;

    }


    const confidence =
        formatPercentage(data.confidence);


    const secondPrediction =
        formatLabel(data.second_prediction);


    const margin =
        formatPercentage(data.top_two_margin);


    let probabilityHTML = "";


    if (data.probabilities &&
        typeof data.probabilities === "object") {

        probabilityHTML = `

            <div class="report-probabilities">

                <h3>Model Class Scores</h3>

                <div class="report-probability-list">

                    ${Object.entries(data.probabilities)

                        .map(([label, value]) => {

                            let numericValue = Number(value);


                            if (!Number.isFinite(numericValue)) {

                                return "";

                            }


                            if (numericValue >= 0 &&
                                numericValue <= 1) {

                                numericValue *= 100;

                            }


                            const width = Math.min(
                                Math.max(numericValue, 0),
                                100
                            );


                            return `

                                <div class="probability-row">

                                    <div class="probability-label">

                                        <span>
                                            ${escapeHTML(formatLabel(label))}
                                        </span>

                                        <span>
                                            ${numericValue.toFixed(2)}%
                                        </span>

                                    </div>

                                    <div class="probability-track">

                                        <div
                                            class="probability-fill"
                                            style="width:${width}%"
                                        ></div>

                                    </div>

                                </div>

                            `;

                        })

                        .join("")}

                </div>

            </div>

        `;

    }


    let heatmapHTML = "";


    if (data.heatmap_base64) {

        let imageData = data.heatmap_base64;


        if (!imageData.startsWith("data:image")) {

            imageData =
                "data:image/png;base64," + imageData;

        }


        heatmapHTML = `

            <div class="report-heatmap">

                <h3>Model Attribution Image</h3>

                <img
                    src="${imageData}"
                    alt="Model attribution overlay"
                >

                <p>
                    This visualization is an experimental
                    gradient-based attribution image.
                    It is not a validated anatomical
                    localization or segmentation result.
                </p>

            </div>

        `;

    }


    reportContent.innerHTML = `

        <div class="disease-report">


            <!-- REPORT HEADER -->

            <div class="disease-report-header">

                <span class="report-badge">
                    Educational Report
                </span>

                <h2>
                    ${escapeHTML(report.title)}
                </h2>

                <p>
                    Generated from an experimental
                    AI classification result.
                </p>

            </div>


            <!-- AI SUMMARY -->

            <div class="report-summary">

                <h3>AI Prediction Summary</h3>


                <div class="report-metric-grid">


                    <div class="report-metric">

                        <span>Model</span>

                        <strong>
                            ${escapeHTML(getModelName())}
                        </strong>

                    </div>


                    <div class="report-metric">

                        <span>Predicted Class</span>

                        <strong>
                            ${escapeHTML(formatLabel(predictedClass))}
                        </strong>

                    </div>


                    <div class="report-metric">

                        <span>Confidence Score</span>

                        <strong>
                            ${confidence}
                        </strong>

                    </div>


                    <div class="report-metric">

                        <span>Second Prediction</span>

                        <strong>
                            ${escapeHTML(secondPrediction)}
                        </strong>

                    </div>


                    <div class="report-metric">

                        <span>Top-two Margin</span>

                        <strong>
                            ${margin}
                        </strong>

                    </div>


                </div>

            </div>


            ${probabilityHTML}


            <!-- EDUCATIONAL INFORMATION -->

            <div class="educational-report-section">

                <h3>1. Overview</h3>

                <p>
                    ${escapeHTML(report.overview)}
                </p>

            </div>


            <div class="educational-report-section">

                <h3>2. Anatomical Context</h3>

                <p>
                    ${escapeHTML(report.anatomy)}
                </p>

            </div>


            <div class="educational-report-section">

                <h3>3. Symptoms and Clinical Context</h3>

                <p>
                    ${escapeHTML(report.symptoms)}
                </p>

            </div>


            <div class="educational-report-section">

                <h3>4. Clinical Evaluation</h3>

                <p>
                    ${escapeHTML(report.evaluation)}
                </p>

            </div>


            <div class="educational-report-section">

                <h3>5. General Management Information</h3>

                <p>
                    ${escapeHTML(report.management)}
                </p>

            </div>


            ${heatmapHTML}


            <!-- DISCLAIMER -->

            <div class="report-disclaimer">

                <h3>Important Medical Disclaimer</h3>

                <p>

                    This report is automatically generated
                    from an experimental machine learning
                    classification and contains general
                    educational information.

                    The prediction, confidence score and
                    attribution visualization are not a
                    medical diagnosis.

                    They have not been established as
                    clinically validated tools for
                    individual diagnosis, treatment
                    selection or medical decision-making.

                    Please consult a qualified healthcare
                    professional for interpretation of
                    brain MRI images and medical concerns.

                </p>

            </div>


        </div>

    `;

}


/* =========================================================
   INITIALIZATION
========================================================= */

document.addEventListener("DOMContentLoaded", function () {

    resetInterface();

    showSection("dashboardSection");

});
