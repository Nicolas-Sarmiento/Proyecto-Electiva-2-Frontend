const API_BASE = 'http://localhost:8080'; // Base del backend

async function loadPatients() {
	try {
		const res = await fetch(`${API_BASE}/patients`);
		if (!res.ok) throw new Error('Error cargando pacientes');
		const patients = await res.json();
		renderPatients(patients);
	} catch (err) {
		console.error(err);
	}
}

function renderPatients(patients) {
	const tbody = document.querySelector('#patientsTable tbody');
	tbody.innerHTML = '';
	patients.forEach(p => {
		const tr = document.createElement('tr');
		tr.innerHTML = `
			<td>${p.id ?? ''}</td>
			<td>${p.document_number ?? p.DocumentNumber ?? ''}</td>
			<td>${p.first_name ?? p.FirstName ?? ''}</td>
			<td>${p.last_name ?? p.LastName ?? ''}</td>
			<td>
				<button class="btn btn-sm btn-outline-primary me-2" data-id="${p.id ?? ''}" onclick="editPatient(${p.id})">Editar</button>
				<button class="btn btn-sm btn-outline-danger" data-id="${p.id ?? ''}" onclick="deletePatient(${p.id})">Eliminar</button>
			</td>
		`;
		tbody.appendChild(tr);
	});
}

async function savePatient(e) {
	if (e) e.preventDefault();
	const id = document.getElementById('patientId').value;
	const payload = {
		document_number: document.getElementById('documentNumber').value.trim(),
		first_name: document.getElementById('firstName').value.trim(),
		last_name: document.getElementById('lastName').value.trim()
	};

	try {
		let res;
		if (id) {
			res = await fetch(`${API_BASE}/${id}`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(payload)
			});
		} else {
			res = await fetch(`${API_BASE}/patients`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(payload)
			});
		}

		if (!res.ok) {
			const text = await res.text();
			throw new Error(text || 'Error saving patient');
		}

		resetForm();
		await loadPatients();
	} catch (err) {
		console.error(err);
		alert('Error al guardar paciente: ' + (err.message || err));
	}
}

async function editPatient(id) {
	try {
		const res = await fetch(`${API_BASE}/${id}`);
		if (!res.ok) throw new Error('Paciente no encontrado');
		const p = await res.json();
		document.getElementById('patientId').value = p.id ?? p.ID ?? '';
		document.getElementById('documentNumber').value = p.document_number ?? p.DocumentNumber ?? '';
		document.getElementById('firstName').value = p.first_name ?? p.FirstName ?? '';
		document.getElementById('lastName').value = p.last_name ?? p.LastName ?? '';
		document.getElementById('saveBtn').textContent = 'Actualizar';
		document.getElementById('cancelBtn').classList.remove('d-none');
	} catch (err) {
		console.error(err);
		alert('Error al obtener paciente');
	}
}

async function deletePatient(id) {
	if (!confirm('¿Eliminar este paciente?')) return;
	try {
		const res = await fetch(`${API_BASE}/${id}`, { method: 'DELETE' });
		if (!res.ok) throw new Error('Error eliminando paciente');
		await loadPatients();
	} catch (err) {
		console.error(err);
		alert('Error al eliminar paciente');
	}
}

function resetForm() {
	document.getElementById('patientId').value = '';
	document.getElementById('patientForm').reset();
	document.getElementById('saveBtn').textContent = 'Guardar';
	document.getElementById('cancelBtn').classList.add('d-none');
}

document.addEventListener('DOMContentLoaded', () => {
	document.getElementById('patientForm').addEventListener('submit', savePatient);
	document.getElementById('cancelBtn').addEventListener('click', resetForm);
	loadPatients();
});

// Expose some functions to global scope for inline onclick handlers
window.editPatient = editPatient;
window.deletePatient = deletePatient;