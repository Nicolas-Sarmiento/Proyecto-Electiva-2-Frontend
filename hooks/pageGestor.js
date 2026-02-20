const API_BASE = 'http://localhost:8080/patients'; // Base del backend
let allergiesItems = [];
let conditionsItems = [];
let patientsCache = [];

function formatDateToDdMmYyyy(dateValue) {
	if (!dateValue) return '';
	const [year, month, day] = dateValue.split('-');
	if (!year || !month || !day) return dateValue;
	return `${day}-${month}-${year}`;
}

function formatDateToInput(dateValue) {
	if (!dateValue) return '';
	if (dateValue.includes('-')) {
		const parts = dateValue.split('-');
		if (parts[0].length === 4) return dateValue;
		if (parts.length === 3) {
			const [day, month, year] = parts;
			return `${year}-${month}-${day}`;
		}
	}
	return '';
}

function getPatientField(patient, ...keys) {
	for (const key of keys) {
		if (patient?.[key] !== undefined && patient?.[key] !== null) {
			return patient[key];
		}
	}
	return '';
}

function renderList(listId, items, type) {
	const list = document.getElementById(listId);
	list.innerHTML = '';

	items.forEach((item, index) => {
		const li = document.createElement('li');
		li.className = 'list-group-item d-flex justify-content-between align-items-center';
		li.innerHTML = `
			<span>${item}</span>
			<button type="button" class="btn btn-sm btn-outline-danger" data-type="${type}" data-index="${index}">Quitar</button>
		`;
		list.appendChild(li);
	});
}

function addItemToList(inputId, listType) {
	const input = document.getElementById(inputId);
	const value = input.value.trim();

	if (!value) return;

	if (listType === 'allergies') {
		allergiesItems.push(value);
		renderList('allergiesList', allergiesItems, 'allergies');
	} else {
		conditionsItems.push(value);
		renderList('conditionsList', conditionsItems, 'conditions');
	}

	input.value = '';
}

function removeItemFromList(listType, index) {
	if (listType === 'allergies') {
		allergiesItems = allergiesItems.filter((_, itemIndex) => itemIndex !== index);
		renderList('allergiesList', allergiesItems, 'allergies');
	} else {
		conditionsItems = conditionsItems.filter((_, itemIndex) => itemIndex !== index);
		renderList('conditionsList', conditionsItems, 'conditions');
	}
}

function toggleGenderOtherInput() {
	const genderSelect = document.getElementById('gender');
	const genderOtherContainer = document.getElementById('genderOtherContainer');
	const genderOtherInput = document.getElementById('genderOther');
	const isOtherSelected = genderSelect.value === 'Otro';

	genderOtherContainer.classList.toggle('d-none', !isOtherSelected);
	genderOtherInput.required = isOtherSelected;
	if (!isOtherSelected) {
		genderOtherInput.value = '';
	}
}

function buildPatientPayload() {
	const selectedGender = document.getElementById('gender').value;
	const customGender = document.getElementById('genderOther').value.trim();
	const gender = selectedGender === 'Otro' ? customGender : selectedGender;


	return {
		document_number: document.getElementById('documentNumber').value.trim(),
		first_name: document.getElementById('firstName').value.trim(),
		last_name: document.getElementById('lastName').value.trim(),
		date_of_birth: formatDateToDdMmYyyy(document.getElementById('dateOfBirth').value),
		gender,
		room: document.getElementById('room').value.trim(),
		blood_type: document.getElementById('bloodType').value.trim(),
		allergies: [...allergiesItems],
		conditions: [...conditionsItems],
		device_id: document.getElementById('deviceId').value.trim(),
		alert_state: document.getElementById('alertState').checked,
		emergency_contact: {
			name: document.getElementById('emergencyName').value.trim(),
			relation: document.getElementById('emergencyRelation').value.trim(),
			phone: document.getElementById('emergencyPhone').value.trim()
		}
	};
}

function formatArrayValue(value) {
	if (Array.isArray(value) && value.length > 0) {
		return value.join(', ');
	}
	return '';
}

function formatEmergencyContactValue(value) {
	if (!value || typeof value !== 'object') return '';
	const name = getPatientField(value, 'name', 'Name');
	const relation = getPatientField(value, 'relation', 'Relation');
	const phone = getPatientField(value, 'phone', 'Phone');
	return [name, relation, phone].filter(Boolean).join(' | ');
}

async function loadPatients() {
	try {
		const res = await fetch(`${API_BASE}`);
		console.log(res)
		const patients = await res.json();
		patientsCache = Array.isArray(patients) ? patients : [];
		renderPatients(patients);
	} catch (err) {
		console.error(err);
	}
}

function renderPatients(patients) {
	const tbody = document.querySelector('#patientsTable tbody');
	tbody.innerHTML = '';
	patients.forEach(p => {
		const patientId = getPatientField(p, 'id', 'Id');
		const documentNumber = getPatientField(p, 'document_number', 'DocumentNumber');
		const firstName = getPatientField(p, 'first_name', 'FirstName');
		const lastName = getPatientField(p, 'last_name', 'LastName');
		const dateOfBirth = getPatientField(p, 'date_of_birth', 'DateOfBirth');
		const gender = getPatientField(p, 'gender', 'Gender');
		const room = getPatientField(p, 'room', 'Room');
		const bloodType = getPatientField(p, 'blood_type', 'BloodType');
		const allergies = formatArrayValue(getPatientField(p, 'allergies', 'Allergies'));
		const conditions = formatArrayValue(getPatientField(p, 'conditions', 'Conditions'));
		const deviceId = getPatientField(p, 'device_id', 'DeviceId');
		const alertState = Boolean(getPatientField(p, 'alert_state', 'AlertState')) ? 'Sí' : 'No';
		const emergencyContact = formatEmergencyContactValue(getPatientField(p, 'emergency_contact', 'EmergencyContact'));

		const tr = document.createElement('tr');
		tr.innerHTML = `
			<td>${patientId}</td>
			<td>${documentNumber}</td>
			<td>${firstName}</td>
			<td>${lastName}</td>
			<td>${dateOfBirth}</td>
			<td>${gender}</td>
			<td>${room}</td>
			<td>${bloodType}</td>
			<td>${allergies}</td>
			<td>${conditions}</td>
			<td>${deviceId}</td>
			<td>${alertState}</td>
			<td>${emergencyContact}</td>
			<td>
				<button class="btn btn-sm btn-outline-primary me-2" data-id="${patientId}" onclick="editPatient(${patientId})">Editar</button>
				<button class="btn btn-sm btn-outline-danger" data-id="${patientId}" onclick="deletePatient(${patientId})">Eliminar</button>
			</td>
		`;
		tbody.appendChild(tr);
	});
}

async function savePatient(e) {
	if (e) e.preventDefault();
	const editingId = document.getElementById('patientId').value;
	const payload = buildPatientPayload();

	try {
		const isEditing = Boolean(editingId);
		const url = isEditing ? `${API_BASE}/${editingId}` : `${API_BASE}`;
		const method = isEditing ? 'PUT' : 'POST';

		await fetch(url, {
			method,
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(payload)
		});

		resetForm();
		await loadPatients();
	} catch (err) {
		console.error(err);
		alert('Error al guardar/actualizar paciente: ' + (err.message || err));
	}
}

function fillFormFromPatient(patient) {
	document.getElementById('patientId').value = getPatientField(patient, 'id', 'Id');
	document.getElementById('documentNumber').value = getPatientField(patient, 'document_number', 'DocumentNumber');
	document.getElementById('firstName').value = getPatientField(patient, 'first_name', 'FirstName');
	document.getElementById('lastName').value = getPatientField(patient, 'last_name', 'LastName');
	document.getElementById('dateOfBirth').value = formatDateToInput(getPatientField(patient, 'date_of_birth', 'DateOfBirth'));

	const genderValue = getPatientField(patient, 'gender', 'Gender');
	const allowedGenders = ['Masculino', 'Femenino', 'Otro'];
	if (allowedGenders.includes(genderValue)) {
		document.getElementById('gender').value = genderValue;
		document.getElementById('genderOther').value = '';
	} else if (genderValue) {
		document.getElementById('gender').value = 'Otro';
		document.getElementById('genderOther').value = genderValue;
	} else {
		document.getElementById('gender').value = '';
		document.getElementById('genderOther').value = '';
	}
	toggleGenderOtherInput();

	document.getElementById('room').value = getPatientField(patient, 'room', 'Room');
	document.getElementById('bloodType').value = getPatientField(patient, 'blood_type', 'BloodType');

	const allergies = getPatientField(patient, 'allergies', 'Allergies');
	allergiesItems = Array.isArray(allergies) ? [...allergies] : [];
	renderList('allergiesList', allergiesItems, 'allergies');

	const conditions = getPatientField(patient, 'conditions', 'Conditions');
	conditionsItems = Array.isArray(conditions) ? [...conditions] : [];
	renderList('conditionsList', conditionsItems, 'conditions');

	document.getElementById('deviceId').value = getPatientField(patient, 'device_id', 'DeviceId');
	document.getElementById('alertState').checked = Boolean(getPatientField(patient, 'alert_state', 'AlertState'));

	const emergencyContact = getPatientField(patient, 'emergency_contact', 'EmergencyContact') || {};
	document.getElementById('emergencyName').value = getPatientField(emergencyContact, 'name', 'Name');
	document.getElementById('emergencyRelation').value = getPatientField(emergencyContact, 'relation', 'Relation');
	document.getElementById('emergencyPhone').value = getPatientField(emergencyContact, 'phone', 'Phone');

	document.getElementById('saveBtn').textContent = 'Actualizar';
	document.getElementById('cancelBtn').classList.remove('d-none');
}

async function editPatient(id, e) {
	if (e) e.preventDefault();
	let patientToEdit = patientsCache.find(p => Number(getPatientField(p, 'id', 'Id')) === Number(id));

	try {
		const res = await fetch(`${API_BASE}/${id}`);
		if (res.ok) {
			patientToEdit = await res.json();
		}
	} catch (err) {
		console.error(err);
	}

	if (!patientToEdit) {
		alert('No se pudieron cargar los datos del paciente para editar.');
		return;
	}

	fillFormFromPatient(patientToEdit);
}

async function deletePatient(id) {
	if (!confirm('¿Eliminar este paciente?')) return;
	try {
		const res = await fetch(`${API_BASE}/${id}`, { method: 'DELETE' });
		console.log(res)
		await loadPatients();
	} catch (err) {
		console.error(err);
		alert('Error al eliminar paciente');
	}
}

function resetForm() {
	document.getElementById('patientId').value = '';
	document.getElementById('patientForm').reset();
	allergiesItems = [];
	conditionsItems = [];
	renderList('allergiesList', allergiesItems, 'allergies');
	renderList('conditionsList', conditionsItems, 'conditions');
	toggleGenderOtherInput();
	document.getElementById('saveBtn').textContent = 'Guardar';
	document.getElementById('cancelBtn').classList.add('d-none');
}

document.addEventListener('DOMContentLoaded', () => {
	document.getElementById('patientForm').addEventListener('submit', savePatient);
	document.getElementById('cancelBtn').addEventListener('click', resetForm);
	document.getElementById('gender').addEventListener('change', toggleGenderOtherInput);
	document.getElementById('addAllergyBtn').addEventListener('click', () => addItemToList('allergyInput', 'allergies'));
	document.getElementById('addConditionBtn').addEventListener('click', () => addItemToList('conditionInput', 'conditions'));

	document.getElementById('allergiesList').addEventListener('click', (event) => {
		if (event.target.matches('button[data-type="allergies"]')) {
			removeItemFromList('allergies', Number(event.target.dataset.index));
		}
	});

	document.getElementById('conditionsList').addEventListener('click', (event) => {
		if (event.target.matches('button[data-type="conditions"]')) {
			removeItemFromList('conditions', Number(event.target.dataset.index));
		}
	});

	toggleGenderOtherInput();
	loadPatients();
});

// Expose some functions to global scope for inline onclick handlers
window.editPatient = editPatient;
window.deletePatient = deletePatient;