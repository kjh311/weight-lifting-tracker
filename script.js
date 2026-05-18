// --- State Management (LocalStorage) ---
const KEYS = {
    EXERCISES: 'lw_exercises',
    SETS: 'lw_sets',
    WORKOUTS: 'lw_workouts',
    MEASUREMENTS: 'lw_measurements'
};

const getData = (key) => JSON.parse(localStorage.getItem(key) || '[]');
const setData = (key, data) => localStorage.setItem(key, JSON.stringify(data));
const generateId = () => Math.random().toString(36).substr(2, 9);

// --- Router ---
const router = {
    currentView: 'home',
    params: {},
    navigate(view, params = {}) {
        this.currentView = view;
        this.params = params;
        this.render();
    },
    render() {
        document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
        const viewEl = document.getElementById(`view-${this.currentView}`);
        if (viewEl) viewEl.classList.remove('hidden');
        
        if (this.currentView === 'home') renderHome();
        if (this.currentView === 'exercise') renderExercise(this.params.id);
        if (this.currentView === 'create-workout') renderCreateWorkout();
        if (this.currentView === 'active-workout') renderActiveWorkout(this.params.id);
        if (this.currentView === 'summary') renderSummary(this.params.progressions);
        
        lucide.createIcons();
        window.scrollTo(0, 0);
    }
};

// --- Utilities ---
function getRecommendation(exId) {
    const exercises = getData(KEYS.EXERCISES);
    const ex = exercises.find(e => e.id === exId);
    const allSets = getData(KEYS.SETS);
    const sets = allSets.filter(s => s.exId === exId).sort((a, b) => new Date(a.date) - new Date(b.date));

    if (!ex || sets.length === 0) return { rec: 0, last: 0 };

    const lastDate = new Date(sets[sets.length - 1].date).toDateString();
    const lastSets = sets.filter(s => new Date(s.date).toDateString() === lastDate);
    const avgReps = lastSets.reduce((acc, s) => acc + s.reps, 0) / lastSets.length;
    const lastWeight = lastSets[lastSets.length - 1].weight;

    let rec = lastWeight;
    if (avgReps > ex.targetReps) rec += 5;
    else if (avgReps < 6) rec = Math.max(0, lastWeight - 5);

    return { rec, last: lastWeight };
}

// --- View: Home ---
function renderHome() {
    const workouts = getData(KEYS.WORKOUTS);
    const container = document.getElementById('workout-list');
    container.innerHTML = workouts.length ? '' : '<p class="text-center p-8 opacity-50">No workouts yet.</p>';
    
    workouts.forEach(w => {
        const div = document.createElement('div');
        div.className = 'item';
        div.innerHTML = `
            <div class="item-info">
                <h3>${w.name}</h3>
                <span>${w.exIds.length} Exercises</span>
            </div>
            <button onclick="router.navigate('active-workout', {id: '${w.id}'})" class="play-btn">
                <i data-lucide="play"></i>
            </button>
        `;
        container.appendChild(div);
    });

    const exercises = getData(KEYS.EXERCISES);
    const select = document.getElementById('home-exercise-select');
    select.innerHTML = '<option value="" disabled selected>Select an exercise</option>';
    
    const groups = exercises.reduce((acc, ex) => {
        if (!acc[ex.muscle]) acc[ex.muscle] = [];
        acc[ex.muscle].push(ex);
        return acc;
    }, {});

    Object.keys(groups).sort().forEach(muscle => {
        const optgroup = document.createElement('optgroup');
        optgroup.label = muscle;
        groups[muscle].forEach(ex => {
            const opt = document.createElement('option');
            opt.value = ex.id;
            opt.textContent = ex.name;
            optgroup.appendChild(opt);
        });
        select.appendChild(optgroup);
    });

    renderMeasurementsList();
}

function handleHomeSelect(el) {
    if (el.value) router.navigate('exercise', { id: el.value });
}

// --- View: Exercise Detail ---
let currentExTab = 'log';
let exChart = null;

function switchExTab(tab) {
    currentExTab = tab;
    document.getElementById('tab-log').classList.toggle('active', tab === 'log');
    document.getElementById('tab-history').classList.toggle('active', tab === 'history');
    document.getElementById('ex-content-log').classList.toggle('hidden', tab !== 'log');
    document.getElementById('ex-content-history').classList.toggle('hidden', tab !== 'history');
    if (tab === 'history') renderChart();
}

function renderExercise(id) {
    const exercises = getData(KEYS.EXERCISES);
    const ex = exercises.find(e => e.id === id);
    if (!ex) return router.navigate('home');

    document.getElementById('ex-title').textContent = ex.name;
    document.getElementById('ex-muscle').textContent = ex.muscle;

    const { rec } = getRecommendation(id);
    const recEl = document.getElementById('ex-rec');
    if (rec > 0) {
        recEl.classList.remove('hidden');
        document.getElementById('ex-rec-text').textContent = `Try ${rec} lbs for ${ex.targetReps} reps.`;
        document.getElementById('ex-weight-input').value = rec;
    } else {
        recEl.classList.add('hidden');
        document.getElementById('ex-weight-input').value = '';
    }

    renderSetsList(id);
    switchExTab('log');
}

function renderSetsList(exId) {
    const allSets = getData(KEYS.SETS);
    const sets = allSets.filter(s => s.exId === exId)
        .sort((a, b) => new Date(b.date) - new Date(a.date));
    const container = document.getElementById('ex-sets-list');
    container.innerHTML = '';

    const groups = {};
    sets.forEach(s => {
        const d = new Date(s.date).toDateString();
        if (!groups[d]) groups[d] = [];
        groups[d].push(s);
    });

    Object.keys(groups).forEach(dateStr => {
        const header = document.createElement('div');
        header.className = 'date-header';
        header.textContent = new Date(dateStr).toLocaleDateString();
        container.appendChild(header);

        groups[dateStr].forEach((s, i) => {
            const div = document.createElement('div');
            div.className = 'set-item';
            div.innerHTML = `
                <span class="set-label">Set ${groups[dateStr].length - i}</span>
                <div class="set-val">${s.weight}<span class="set-unit">lbs</span> × ${s.reps}<span class="set-unit">reps</span></div>
            `;
            container.appendChild(div);
        });
    });
}

function handleLogSet() {
    const exId = router.params.id;
    const weight = parseInt(document.getElementById('ex-weight-input').value);
    const reps = parseInt(document.getElementById('ex-reps-input').value);
    if (!weight || !reps) return;

    const sets = getData(KEYS.SETS);
    sets.push({ id: generateId(), exId, weight, reps, date: new Date().toISOString() });
    setData(KEYS.SETS, sets);
    
    document.getElementById('ex-reps-input').value = '';
    renderSetsList(exId);
}

function renderChart() {
    const exId = router.params.id;
    const allSets = getData(KEYS.SETS);
    const sets = allSets.filter(s => s.exId === exId).sort((a,b) => new Date(a.date) - new Date(b.date));
    
    const ctx = document.getElementById('exerciseChart').getContext('2d');
    if (exChart) exChart.destroy();

    exChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: sets.map(s => new Date(s.date).toLocaleDateString()),
            datasets: [
                {
                    label: 'Weight (lbs)',
                    data: sets.map(s => s.weight),
                    borderColor: '#2563eb',
                    backgroundColor: '#2563eb',
                    yAxisID: 'y',
                    tension: 0.3
                },
                {
                    label: 'Reps',
                    data: sets.map(s => s.reps),
                    borderColor: '#10b981',
                    backgroundColor: '#10b981',
                    yAxisID: 'y1',
                    tension: 0.3
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { type: 'linear', position: 'left' },
                y1: { type: 'linear', position: 'right', grid: { drawOnChartArea: false } }
            }
        }
    });
}

// --- View: Create Workout ---
let workoutSequence = [];

function renderCreateWorkout() {
    workoutSequence = [];
    document.getElementById('workout-name-input').value = '';
    renderAvailableExercises();
    renderWorkoutSequence();
}

function renderAvailableExercises() {
    const exercises = getData(KEYS.EXERCISES);
    const container = document.getElementById('available-exercises-list');
    container.innerHTML = '';
    exercises.forEach(ex => {
        const btn = document.createElement('button');
        btn.className = 'item full-width';
        btn.onclick = () => {
            workoutSequence.push(ex);
            renderWorkoutSequence();
        };
        btn.innerHTML = `
            <div class="item-info">
                <h3>${ex.name}</h3>
                <span>${ex.muscle}</span>
            </div>
            <i data-lucide="plus" class="text-primary"></i>
        `;
        container.appendChild(btn);
    });
    lucide.createIcons();
}

function renderWorkoutSequence() {
    const container = document.getElementById('workout-sequence-list');
    container.innerHTML = workoutSequence.length ? '' : '<p class="p-4 opacity-50 border-dashed border-2 rounded-xl text-center">No exercises added.</p>';
    workoutSequence.forEach((ex, i) => {
        const div = document.createElement('div');
        div.className = 'item';
        div.innerHTML = `
            <div class="flex items-center gap-3">
                <span class="badge">${i + 1}</span>
                <span class="font-bold">${ex.name}</span>
            </div>
            <button onclick="workoutSequence.splice(${i}, 1); renderWorkoutSequence();" class="btn-icon"><i data-lucide="trash-2"></i></button>
        `;
        container.appendChild(div);
    });
    lucide.createIcons();
}

function handleSaveWorkout() {
    const name = document.getElementById('workout-name-input').value;
    if (!name || !workoutSequence.length) return;
    const workouts = getData(KEYS.WORKOUTS);
    workouts.push({ id: generateId(), name, exIds: workoutSequence.map(e => e.id) });
    setData(KEYS.WORKOUTS, workouts);
    router.navigate('home');
}

// --- View: Active Workout ---
let activeWorkout = null;
let activeStep = 0;
let progressions = [];

function renderActiveWorkout(id) {
    const workouts = getData(KEYS.WORKOUTS);
    const exercises = getData(KEYS.EXERCISES);
    const w = workouts.find(i => i.id === id);
    if (!w) return router.navigate('home');

    activeWorkout = { ...w, exercises: w.exIds.map(eid => exercises.find(ex => ex.id === eid)).filter(Boolean) };
    activeStep = 0;
    progressions = [];
    loadActiveStep();
}

function loadActiveStep() {
    const ex = activeWorkout.exercises[activeStep];
    document.getElementById('active-workout-name').textContent = activeWorkout.name;
    document.getElementById('active-workout-step').textContent = `Exercise ${activeStep + 1} of ${activeWorkout.exercises.length}`;
    document.getElementById('active-ex-name').textContent = ex.name;
    document.getElementById('active-target-reps').textContent = `Target: ${ex.targetReps}`;

    const { rec, last } = getRecommendation(ex.id);
    const toast = document.getElementById('active-progression-toast');
    if (rec > last && last > 0) {
        toast.classList.remove('hidden');
        document.getElementById('active-progression-text').textContent = `Progressing to ${rec} lbs today.`;
        progressions.push({ name: ex.name, old: last, new: rec });
    } else {
        toast.classList.add('hidden');
    }

    document.getElementById('active-weight-input').value = rec > 0 ? rec : '';
    document.getElementById('active-reps-input').value = '';
    renderActiveSets(ex.id);
    
    document.getElementById('active-next-btn').innerHTML = 
        activeStep === activeWorkout.exercises.length - 1 
        ? 'Finish Workout <i data-lucide="check-circle"></i>' 
        : 'Next Exercise <i data-lucide="chevron-right"></i>';
    
    lucide.createIcons();
}

function renderActiveSets(exId) {
    const allSets = getData(KEYS.SETS);
    const sets = allSets.filter(s => s.exId === exId && new Date(s.date).toDateString() === new Date().toDateString()).reverse();
    const container = document.getElementById('active-sets-list');
    container.innerHTML = '';
    sets.forEach((s, i) => {
        const div = document.createElement('div');
        div.className = 'set-item';
        div.innerHTML = `
            <span class="set-label">Set ${sets.length - i}</span>
            <div class="set-val">${s.weight}<span class="set-unit">lbs</span> × ${s.reps}<span class="set-unit">reps</span></div>
        `;
        container.appendChild(div);
    });
}

function handleActiveLogSet() {
    const ex = activeWorkout.exercises[activeStep];
    const weight = parseInt(document.getElementById('active-weight-input').value);
    const reps = parseInt(document.getElementById('active-reps-input').value);
    if (!weight || !reps) return;

    const sets = getData(KEYS.SETS);
    sets.push({ id: generateId(), exId: ex.id, weight, reps, date: new Date().toISOString() });
    setData(KEYS.SETS, sets);
    
    document.getElementById('active-reps-input').value = '';
    renderActiveSets(ex.id);
}

function handleActiveNext() {
    if (activeStep < activeWorkout.exercises.length - 1) {
        activeStep++;
        loadActiveStep();
    } else {
        router.navigate('summary', { progressions });
    }
}

// --- View: Summary ---
function renderSummary(progs) {
    const container = document.getElementById('summary-progressions');
    container.innerHTML = progs.length ? '<h3>Progressions</h3>' : '';
    progs.forEach(p => {
        const div = document.createElement('div');
        div.className = 'progression-item';
        div.innerHTML = `
            <div class="progression-name">${p.name}</div>
            <div class="progression-detail">Level up! ${p.old} lbs → <strong>${p.new} lbs</strong></div>
        `;
        container.appendChild(div);
    });
}

// --- Global Handlers ---
function toggleModal(id, show) {
    document.getElementById(id).classList.toggle('hidden', !show);
    if (!show && id === 'exercise-modal' && editingExId) {
        resetExerciseModal();
    }
}

function resetExerciseModal() {
    editingExId = null;
    const btn = document.querySelector('#exercise-modal .btn-primary');
    btn.textContent = 'Create';
    btn.onclick = handleCreateExercise;
    document.getElementById('new-ex-name').value = '';
    document.getElementById('new-ex-target').value = '10';
}

function handleCreateExercise() {
    const name = document.getElementById('new-ex-name').value;
    const muscle = document.getElementById('new-ex-muscle').value;
    const target = parseInt(document.getElementById('new-ex-target').value);
    if (!name || !target) return;

    const exercises = getData(KEYS.EXERCISES);
    const newEx = { id: generateId(), name, muscle, targetReps: target };
    exercises.push(newEx);
    setData(KEYS.EXERCISES, exercises);

    toggleModal('exercise-modal', false);
    renderHome();
}

let editingExId = null;

function handleEditExercise() {
    const id = router.params.id;
    const exercises = getData(KEYS.EXERCISES);
    const ex = exercises.find(e => e.id === id);
    if (!ex) return;

    editingExId = id;
    document.getElementById('new-ex-name').value = ex.name;
    document.getElementById('new-ex-muscle').value = ex.muscle;
    document.getElementById('new-ex-target').value = ex.targetReps || 10;

    // Temporarily change button
    const btn = document.querySelector('#exercise-modal .btn-primary');
    btn.textContent = 'Save Changes';
    btn.onclick = handleSaveExerciseEdit;

    toggleModal('exercise-modal', true);
}

function handleSaveExerciseEdit() {
    const name = document.getElementById('new-ex-name').value;
    const muscle = document.getElementById('new-ex-muscle').value;
    const target = parseInt(document.getElementById('new-ex-target').value);
    if (!name || !target || !editingExId) return;

    const exercises = getData(KEYS.EXERCISES);
    const ex = exercises.find(e => e.id === editingExId);
    if (ex) {
        ex.name = name;
        ex.muscle = muscle;
        ex.targetReps = target;
        setData(KEYS.EXERCISES, exercises);
    }

    editingExId = null;
    const btn = document.querySelector('#exercise-modal .btn-primary');
    btn.textContent = 'Create';
    btn.onclick = handleCreateExercise;

    toggleModal('exercise-modal', false);
    router.navigate('home'); // show updated names/categories in lists
}

function handleDeleteExercise() {
    if (!confirm('Delete this exercise and all its data?')) return;
    const id = router.params.id;
    let exercises = getData(KEYS.EXERCISES);
    exercises = exercises.filter(e => e.id !== id);
    setData(KEYS.EXERCISES, exercises);

    // Remove from workouts
    let workouts = getData(KEYS.WORKOUTS);
    workouts.forEach(w => {
        w.exIds = w.exIds.filter(eid => eid !== id);
    });
    workouts = workouts.filter(w => w.exIds.length > 0);
    setData(KEYS.WORKOUTS, workouts);

    // Optionally keep sets or delete them too — here we keep history
    router.navigate('home');
}

// --- Measurements ---
function renderMeasurementsList() {
    const measurements = getData(KEYS.MEASUREMENTS)
        .sort((a, b) => new Date(b.date) - new Date(a.date));
    const container = document.getElementById('measurements-list');
    container.innerHTML = measurements.length ? '' : '<p class="text-center p-4 opacity-50">No measurements yet.</p>';

    measurements.slice(0, 5).forEach(m => {
        const div = document.createElement('div');
        div.className = 'item';
        const dateStr = new Date(m.date).toLocaleDateString();
        div.innerHTML = `
            <div>
                <div class="font-bold">${dateStr}</div>
                <div class="text-sm opacity-70">${m.weight || '-'} lbs${m.waist ? ` • ${m.waist}" waist` : ''}</div>
            </div>
            <i data-lucide="trending-up" class="text-primary"></i>
        `;
        div.onclick = () => showMeasurementChart(m.id);
        container.appendChild(div);
    });
    lucide.createIcons();
}

function handleLogMeasurement() {
    const weight = parseFloat(document.getElementById('meas-weight').value);
    const waist = parseFloat(document.getElementById('meas-waist').value);
    const chest = parseFloat(document.getElementById('meas-chest').value);
    const arms = parseFloat(document.getElementById('meas-arms').value);

    if (!weight && !waist && !chest && !arms) return;

    const measurements = getData(KEYS.MEASUREMENTS);
    const entry = {
        id: generateId(),
        date: new Date().toISOString(),
        weight: weight || null,
        waist: waist || null,
        chest: chest || null,
        arms: arms || null
    };
    measurements.push(entry);
    setData(KEYS.MEASUREMENTS, measurements);

    toggleModal('measurement-modal', false);
    // clear inputs
    ['meas-weight','meas-waist','meas-chest','meas-arms'].forEach(id => document.getElementById(id).value = '');
    renderHome();
}

let measChart = null;

function showMeasurementChart(id) {
    const measurements = getData(KEYS.MEASUREMENTS).sort((a,b) => new Date(a.date) - new Date(b.date));
    const data = measurements;

    // Create a simple chart view using alert/modal like or reuse existing canvas? For now use a new dynamic chart
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 640px;">
            <button class="btn-close" style="float:right"><i data-lucide="x"></i></button>
            <h2>Measurement Progress</h2>
            <div class="chart-container" style="height: 300px; margin-top: 1rem;">
                <canvas id="measChart"></canvas>
            </div>
            <p class="text-xs opacity-60 mt-2">Weight in lbs • Other measurements in inches</p>
        </div>
    `;
    document.getElementById('app').appendChild(modal);

    const ctx = modal.querySelector('#measChart').getContext('2d');
    if (measChart) measChart.destroy();

    const labels = data.map(d => new Date(d.date).toLocaleDateString());
    const datasets = [
        {
            label: 'Weight (lbs)',
            data: data.map(d => d.weight),
            borderColor: '#2563eb',
            yAxisID: 'y',
            tension: 0.3
        }
    ];
    if (data.some(d => d.waist)) datasets.push({ label: 'Waist (in)', data: data.map(d => d.waist), borderColor: '#10b981', yAxisID: 'y1', tension: 0.3 });
    if (data.some(d => d.chest)) datasets.push({ label: 'Chest (in)', data: data.map(d => d.chest), borderColor: '#f59e0b', yAxisID: 'y1', tension: 0.3 });
    if (data.some(d => d.arms)) datasets.push({ label: 'Arms (in)', data: data.map(d => d.arms), borderColor: '#8b5cf6', yAxisID: 'y1', tension: 0.3 });

    measChart = new Chart(ctx, {
        type: 'line',
        data: { labels, datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { type: 'linear', position: 'left', title: { display: true, text: 'lbs' } },
                y1: { type: 'linear', position: 'right', title: { display: true, text: 'inches' }, grid: { drawOnChartArea: false } }
            }
        }
    });

    modal.querySelector('.btn-close').onclick = () => {
        modal.remove();
        if (measChart) { measChart.destroy(); measChart = null; }
    };
    lucide.createIcons();
}

// --- Init ---
window.onload = () => router.render();
