// ===================================
// VARIABLES GLOBALES
// ===================================
let lesionesGlobal = [];
let permisosGlobal = [];
let registroActualId = null;
let tipoActual = null; // 'lesion' o 'permiso'
let firestoreListenerLesiones = null;
let firestoreListenerPermisos = null;

// ===================================
// INICIALIZACIÓN
// ===================================
document.addEventListener('DOMContentLoaded', () => {
  console.log('📄 DOM cargado, esperando Firebase...');
  
  window.addEventListener('firebaseReady', () => {
    console.log('✅ Firebase detectado, iniciando aplicación...');
    inicializarApp();
  });
  
  const checkFirebase = setInterval(() => {
    if (window.firebaseDB) {
      console.log('✅ Firebase detectado (polling), iniciando aplicación...');
      clearInterval(checkFirebase);
      window.removeEventListener('firebaseReady', inicializarApp);
      inicializarApp();
    }
  }, 100);
  
  setTimeout(() => {
    if (!window.firebaseDB) {
      console.error('❌ Firebase no se cargó después de 10 segundos');
      clearInterval(checkFirebase);
      mostrarError('No se pudo conectar a Firebase. Por favor, recarga la página.');
      ocultarPantallaCarga();
    }
  }, 10000);
});

function inicializarApp() {
  console.log('🚀 Inicializando aplicación...');
  configurarEventListeners();
  cargarLesiones();
  cargarPermisos();
  console.log('✅ Aplicación inicializada');
}

// ===================================
// CONFIGURAR EVENT LISTENERS
// ===================================
function configurarEventListeners() {
  // Tabs principales
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => cambiarTab(e.currentTarget.dataset.tab));
  });
  
  // Filtros de Lesiones
  document.getElementById('buscadorLesiones')?.addEventListener('input', filtrarLesiones);
  document.getElementById('filtroCategoriasLesiones')?.addEventListener('change', filtrarLesiones);
  document.getElementById('filtroTipoLesion')?.addEventListener('change', filtrarLesiones);
  document.getElementById('filtroEstadoLesion')?.addEventListener('change', filtrarLesiones);
  document.getElementById('btnLimpiarFiltrosLesiones')?.addEventListener('click', limpiarFiltrosLesiones);
  
  // Filtros de Permisos
  document.getElementById('buscadorPermisos')?.addEventListener('input', filtrarPermisos);
  document.getElementById('filtroCategoriasPermisos')?.addEventListener('change', filtrarPermisos);
  document.getElementById('filtroMotivoPermiso')?.addEventListener('change', filtrarPermisos);
  document.getElementById('filtroEstadoPermiso')?.addEventListener('change', filtrarPermisos);
  document.getElementById('btnLimpiarFiltrosPermisos')?.addEventListener('click', limpiarFiltrosPermisos);
  
  // Botón exportar PDF
  document.getElementById('btnExportarPDF')?.addEventListener('click', exportarAPDF);
  
  // Modal
  document.querySelectorAll('[data-close]').forEach(el => {
    el.addEventListener('click', cerrarModal);
  });
}

// ===================================
// CAMBIAR TAB PRINCIPAL
// ===================================
function cambiarTab(tabName) {
  // Actualizar botones
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
  
  // Actualizar contenido
  document.querySelectorAll('.tab-content').forEach(content => {
    content.classList.remove('active');
  });
  document.getElementById(`tab-${tabName}`).classList.add('active');
  
  console.log(`📑 Tab cambiado a: ${tabName}`);
}

// ===================================
// CARGAR LESIONES DESDE FIREBASE
// ===================================
function cargarLesiones() {
  try {
    console.log('🩹 Cargando lesiones...');
    
    const lesionesRef = window.firebaseCollection(window.firebaseDB, 'lesiones');
    const q = window.firebaseQuery(lesionesRef, window.firebaseOrderBy('timestamp', 'desc'));
    
    firestoreListenerLesiones = window.firebaseOnSnapshot(q, (querySnapshot) => {
      lesionesGlobal = [];
      
      querySnapshot.forEach((doc) => {
        lesionesGlobal.push({
          id: doc.id,
          ...doc.data()
        });
      });
      
      console.log(`✅ ${lesionesGlobal.length} lesiones cargadas`);
      
      actualizarEstadisticasLesiones();
      renderizarTablaLesiones(lesionesGlobal);
      actualizarBadge('badgeLesiones', lesionesGlobal.length);
      
      ocultarPantallaCarga();
      
    }, (error) => {
      console.error('❌ Error al cargar lesiones:', error);
      mostrarError(`Error al cargar lesiones: ${error.message}`);
      ocultarPantallaCarga();
    });
    
  } catch (error) {
    console.error('❌ Error al configurar listener de lesiones:', error);
    mostrarError('Error al cargar lesiones.');
    ocultarPantallaCarga();
  }
}

// ===================================
// CARGAR PERMISOS DESDE FIREBASE
// ===================================
function cargarPermisos() {
  try {
    console.log('📋 Cargando permisos...');
    
    const permisosRef = window.firebaseCollection(window.firebaseDB, 'permisos');
    const q = window.firebaseQuery(permisosRef, window.firebaseOrderBy('timestamp', 'desc'));
    
    firestoreListenerPermisos = window.firebaseOnSnapshot(q, (querySnapshot) => {
      permisosGlobal = [];
      
      querySnapshot.forEach((doc) => {
        permisosGlobal.push({
          id: doc.id,
          ...doc.data()
        });
      });
      
      console.log(`✅ ${permisosGlobal.length} permisos cargados`);
      
      actualizarEstadisticasPermisos();
      renderizarTablaPermisos(permisosGlobal);
      actualizarBadge('badgePermisos', permisosGlobal.length);
      
      ocultarPantallaCarga();
      
    }, (error) => {
      console.error('❌ Error al cargar permisos:', error);
      mostrarError(`Error al cargar permisos: ${error.message}`);
      ocultarPantallaCarga();
    });
    
  } catch (error) {
    console.error('❌ Error al configurar listener de permisos:', error);
    mostrarError('Error al cargar permisos.');
    ocultarPantallaCarga();
  }
}

// ===================================
// ACTUALIZAR ESTADÍSTICAS - LESIONES
// ===================================
function actualizarEstadisticasLesiones() {
  const total = lesionesGlobal.length;
  const activas = lesionesGlobal.filter(l => l.estado === 'activa').length;
  const recuperadas = lesionesGlobal.filter(l => l.estado === 'recuperada').length;
  const graves = lesionesGlobal.filter(l => l.nivelDolor >= 7).length;
  
  document.getElementById('totalLesiones').textContent = total;
  document.getElementById('lesionesActivas').textContent = activas;
  document.getElementById('lesionesRecuperadas').textContent = recuperadas;
  document.getElementById('lesionesGraves').textContent = graves;
}

// ===================================
// ACTUALIZAR ESTADÍSTICAS - PERMISOS
// ===================================
function actualizarEstadisticasPermisos() {
  const total = permisosGlobal.length;
  const pendientes = permisosGlobal.filter(p => p.estado === 'pendiente').length;
  const aprobados = permisosGlobal.filter(p => p.estado === 'aprobado').length;
  const rechazados = permisosGlobal.filter(p => p.estado === 'rechazado').length;
  
  document.getElementById('totalPermisos').textContent = total;
  document.getElementById('permisosPendientes').textContent = pendientes;
  document.getElementById('permisosAprobados').textContent = aprobados;
  document.getElementById('permisosRechazados').textContent = rechazados;
}

// ===================================
// RENDERIZAR TABLA - LESIONES
// ===================================
function renderizarTablaLesiones(lesiones) {
  const tbody = document.getElementById('lesionesTabla');
  const countElement = document.getElementById('lesionesCount');
  
  if (!tbody || !countElement) return;
  
  if (lesiones.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="no-registros">No se encontraron lesiones</td></tr>`;
    countElement.textContent = 'No hay lesiones para mostrar';
    return;
  }
  
  countElement.textContent = `Mostrando ${lesiones.length} lesión${lesiones.length !== 1 ? 'es' : ''}`;
  
  tbody.innerHTML = lesiones.map(lesion => {
    const fecha = lesion.fechaRegistro ? new Date(lesion.fechaRegistro).toLocaleDateString('es-MX') : 'N/A';
    const estado = lesion.estado || 'activa';
    const nivelDolor = lesion.nivelDolor || 0;
    let nivelClase = 'bajo';
    
    if (nivelDolor >= 7) nivelClase = 'alto';
    else if (nivelDolor >= 4) nivelClase = 'medio';
    
    return `
      <tr>
        <td data-label="Fecha">${fecha}</td>
        <td data-label="Nombre">${lesion.nombre || 'N/A'}</td>
        <td data-label="Categoría">${lesion.categoria || 'N/A'}</td>
        <td data-label="Tipo Lesión">${lesion.tipoLesion || 'N/A'}</td>
        <td data-label="Zona">${lesion.zonaAfectada || 'N/A'}</td>
        <td data-label="Nivel Dolor">
          <span class="nivel-dolor ${nivelClase}">${nivelDolor}/10</span>
        </td>
        <td data-label="Estado">
          <span class="estado-badge ${estado}">${estado}</span>
        </td>
        <td data-label="Acciones">
          <button class="btn-ver" onclick="abrirModalLesion('${lesion.id}')">Ver Detalle</button>
        </td>
      </tr>
    `;
  }).join('');
}

// ===================================
// RENDERIZAR TABLA - PERMISOS
// ===================================
function renderizarTablaPermisos(permisos) {
  const tbody = document.getElementById('permisosTabla');
  const countElement = document.getElementById('permisosCount');
  
  if (!tbody || !countElement) return;
  
  if (permisos.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9" class="no-registros">No se encontraron permisos</td></tr>`;
    countElement.textContent = 'No hay permisos para mostrar';
    return;
  }
  
  countElement.textContent = `Mostrando ${permisos.length} permiso${permisos.length !== 1 ? 's' : ''}`;
  
  tbody.innerHTML = permisos.map(permiso => {
    const fecha = permiso.fechaRegistro ? new Date(permiso.fechaRegistro).toLocaleDateString('es-MX') : 'N/A';
    const estado = permiso.estado || 'pendiente';
    
    return `
      <tr>
        <td data-label="Fecha Registro">${fecha}</td>
        <td data-label="Nombre">${permiso.nombre || 'N/A'}</td>
        <td data-label="Categoría">${permiso.categoria || 'N/A'}</td>
        <td data-label="Motivo">${permiso.motivo || 'N/A'}</td>
        <td data-label="Fecha Inicio">${permiso.fechaInicio || 'N/A'}</td>
        <td data-label="Fecha Fin">${permiso.fechaFin || 'N/A'}</td>
        <td data-label="Días">${permiso.diasPermiso || 'N/A'}</td>
        <td data-label="Estado">
          <span class="estado-badge ${estado}">${estado}</span>
        </td>
        <td data-label="Acciones">
          <button class="btn-ver" onclick="abrirModalPermiso('${permiso.id}')">Ver Detalle</button>
        </td>
      </tr>
    `;
  }).join('');
}

// ===================================
// FILTRAR LESIONES
// ===================================
function filtrarLesiones() {
  const busqueda = document.getElementById('buscadorLesiones')?.value.toLowerCase() || '';
  const categoria = document.getElementById('filtroCategoriasLesiones')?.value || '';
  const tipo = document.getElementById('filtroTipoLesion')?.value || '';
  const estado = document.getElementById('filtroEstadoLesion')?.value || '';
  
  const filtradas = lesionesGlobal.filter(lesion => {
    const coincideBusqueda = busqueda === '' || lesion.nombre?.toLowerCase().includes(busqueda);
    const coincideCategoria = categoria === '' || lesion.categoria === categoria;
    const coincideTipo = tipo === '' || lesion.tipoLesion === tipo;
    const coincideEstado = estado === '' || lesion.estado === estado;
    
    return coincideBusqueda && coincideCategoria && coincideTipo && coincideEstado;
  });
  
  renderizarTablaLesiones(filtradas);
}

// ===================================
// FILTRAR PERMISOS
// ===================================
function filtrarPermisos() {
  const busqueda = document.getElementById('buscadorPermisos')?.value.toLowerCase() || '';
  const categoria = document.getElementById('filtroCategoriasPermisos')?.value || '';
  const motivo = document.getElementById('filtroMotivoPermiso')?.value || '';
  const estado = document.getElementById('filtroEstadoPermiso')?.value || '';
  
  const filtrados = permisosGlobal.filter(permiso => {
    const coincideBusqueda = busqueda === '' || permiso.nombre?.toLowerCase().includes(busqueda);
    const coincideCategoria = categoria === '' || permiso.categoria === categoria;
    const coincideMotivo = motivo === '' || permiso.motivo === motivo;
    const coincideEstado = estado === '' || permiso.estado === estado;
    
    return coincideBusqueda && coincideCategoria && coincideMotivo && coincideEstado;
  });
  
  renderizarTablaPermisos(filtrados);
}

// ===================================
// LIMPIAR FILTROS
// ===================================
function limpiarFiltrosLesiones() {
  document.getElementById('buscadorLesiones').value = '';
  document.getElementById('filtroCategoriasLesiones').value = '';
  document.getElementById('filtroTipoLesion').value = '';
  document.getElementById('filtroEstadoLesion').value = '';
  renderizarTablaLesiones(lesionesGlobal);
}

function limpiarFiltrosPermisos() {
  document.getElementById('buscadorPermisos').value = '';
  document.getElementById('filtroCategoriasPermisos').value = '';
  document.getElementById('filtroMotivoPermiso').value = '';
  document.getElementById('filtroEstadoPermiso').value = '';
  renderizarTablaPermisos(permisosGlobal);
}

// ===================================
// ABRIR MODAL - LESIÓN
// ===================================
function abrirModalLesion(id) {
  registroActualId = id;
  tipoActual = 'lesion';
  const lesion = lesionesGlobal.find(l => l.id === id);
  
  if (!lesion) {
    console.error('Lesión no encontrada:', id);
    return;
  }
  
  // Actualizar título
  document.getElementById('registroModalTitulo').textContent = `Lesión de ${lesion.nombre || 'Sin nombre'}`;
  
  // Estado badge
  const estadoBadge = document.getElementById('registroEstadoBadge');
  estadoBadge.textContent = lesion.estado || 'activa';
  estadoBadge.className = `estado-badge ${lesion.estado || 'activa'}`;
  
  // Cuerpo del modal
  const modalBody = document.getElementById('modalBody');
  modalBody.innerHTML = `
    <div class="datos-grid">
      <div class="dato-item">
        <div class="dato-label">Nombre Completo</div>
        <div class="dato-valor">${lesion.nombre || 'N/A'}</div>
      </div>
      <div class="dato-item">
        <div class="dato-label">Celular</div>
        <div class="dato-valor">${lesion.celular || 'N/A'}</div>
      </div>
      <div class="dato-item">
        <div class="dato-label">Categoría</div>
        <div class="dato-valor">${lesion.categoria || 'N/A'}</div>
      </div>
      <div class="dato-item">
        <div class="dato-label">Tipo de Lesión</div>
        <div class="dato-valor">${lesion.tipoLesion || 'N/A'}</div>
      </div>
      <div class="dato-item">
        <div class="dato-label">Zona Afectada</div>
        <div class="dato-valor">${lesion.zonaAfectada || 'N/A'}</div>
      </div>
      <div class="dato-item">
        <div class="dato-label">Nivel de Dolor</div>
        <div class="dato-valor">${lesion.nivelDolor || 0}/10</div>
      </div>
      <div class="dato-item">
        <div class="dato-label">Estado</div>
        <div class="dato-valor">${lesion.estado || 'activa'}</div>
      </div>
      <div class="dato-item">
        <div class="dato-label">Fecha Registro</div>
        <div class="dato-valor">${lesion.fechaRegistro ? new Date(lesion.fechaRegistro).toLocaleString('es-MX') : 'N/A'}</div>
      </div>
      <div class="dato-item" style="grid-column: 1 / -1;">
        <div class="dato-label">Descripción</div>
        <div class="dato-valor">${lesion.descripcion || 'Sin descripción'}</div>
      </div>
    </div>
  `;
  
  // Footer con acciones
  const modalFooter = document.getElementById('modalFooter');
  modalFooter.innerHTML = `
    <button class="btn-accion recuperado" onclick="cambiarEstadoLesion('recuperada')">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <polyline points="20 6 9 17 4 12"/>
      </svg>
      <span>Marcar Recuperado</span>
    </button>
    <button class="btn-accion eliminar" onclick="eliminarRegistro('lesion')">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="3 6 5 6 21 6"/>
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
      </svg>
      <span>Eliminar</span>
    </button>
  `;
  
  // Mostrar modal
  document.getElementById('registroModal').setAttribute('aria-hidden', 'false');
}

// ===================================
// ABRIR MODAL - PERMISO
// ===================================
function abrirModalPermiso(id) {
  registroActualId = id;
  tipoActual = 'permiso';
  const permiso = permisosGlobal.find(p => p.id === id);
  
  if (!permiso) {
    console.error('Permiso no encontrado:', id);
    return;
  }
  
  // Actualizar título
  document.getElementById('registroModalTitulo').textContent = `Permiso de ${permiso.nombre || 'Sin nombre'}`;
  
  // Estado badge
  const estadoBadge = document.getElementById('registroEstadoBadge');
  estadoBadge.textContent = permiso.estado || 'pendiente';
  estadoBadge.className = `estado-badge ${permiso.estado || 'pendiente'}`;
  
  // Cuerpo del modal
  const modalBody = document.getElementById('modalBody');
  modalBody.innerHTML = `
    <div class="datos-grid">
      <div class="dato-item">
        <div class="dato-label">Nombre Completo</div>
        <div class="dato-valor">${permiso.nombre || 'N/A'}</div>
      </div>
      <div class="dato-item">
        <div class="dato-label">Celular</div>
        <div class="dato-valor">${permiso.celular || 'N/A'}</div>
      </div>
      <div class="dato-item">
        <div class="dato-label">Categoría</div>
        <div class="dato-valor">${permiso.categoria || 'N/A'}</div>
      </div>
      <div class="dato-item">
        <div class="dato-label">Motivo</div>
        <div class="dato-valor">${permiso.motivo || 'N/A'}</div>
      </div>
      <div class="dato-item">
        <div class="dato-label">Fecha Inicio</div>
        <div class="dato-valor">${permiso.fechaInicio || 'N/A'}</div>
      </div>
      <div class="dato-item">
        <div class="dato-label">Fecha Fin</div>
        <div class="dato-valor">${permiso.fechaFin || 'N/A'}</div>
      </div>
      <div class="dato-item">
        <div class="dato-label">Días de Permiso</div>
        <div class="dato-valor">${permiso.diasPermiso || 'N/A'}</div>
      </div>
      <div class="dato-item">
        <div class="dato-label">Estado</div>
        <div class="dato-valor">${permiso.estado || 'pendiente'}</div>
      </div>
      <div class="dato-item">
        <div class="dato-label">Fecha Registro</div>
        <div class="dato-valor">${permiso.fechaRegistro ? new Date(permiso.fechaRegistro).toLocaleString('es-MX') : 'N/A'}</div>
      </div>
      <div class="dato-item" style="grid-column: 1 / -1;">
        <div class="dato-label">Descripción</div>
        <div class="dato-valor">${permiso.descripcion || 'Sin descripción'}</div>
      </div>
    </div>
  `;
  
  // Footer con acciones
  const modalFooter = document.getElementById('modalFooter');
  modalFooter.innerHTML = `
    <button class="btn-accion aprobar" onclick="cambiarEstadoPermiso('aprobado')">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <polyline points="20 6 9 17 4 12"/>
      </svg>
      <span>Aprobar</span>
    </button>
    <button class="btn-accion rechazar" onclick="cambiarEstadoPermiso('rechazado')">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <line x1="18" y1="6" x2="6" y2="18"/>
        <line x1="6" y1="6" x2="18" y2="18"/>
      </svg>
      <span>Rechazar</span>
    </button>
    <button class="btn-accion eliminar" onclick="eliminarRegistro('permiso')">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="3 6 5 6 21 6"/>
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
      </svg>
      <span>Eliminar</span>
    </button>
  `;
  
  // Mostrar modal
  document.getElementById('registroModal').setAttribute('aria-hidden', 'false');
}

// ===================================
// CAMBIAR ESTADO - LESIÓN
// ===================================
async function cambiarEstadoLesion(nuevoEstado) {
  if (!registroActualId) return;
  
  try {
    const docRef = window.firebaseDoc(window.firebaseDB, 'lesiones', registroActualId);
    await window.firebaseUpdateDoc(docRef, {
      estado: nuevoEstado
    });
    
    alert(`Estado cambiado a: ${nuevoEstado}`);
    cerrarModal();
  } catch (error) {
    console.error('Error al cambiar estado:', error);
    alert('Error al cambiar el estado');
  }
}

// ===================================
// CAMBIAR ESTADO - PERMISO
// ===================================
async function cambiarEstadoPermiso(nuevoEstado) {
  if (!registroActualId) return;
  
  try {
    const docRef = window.firebaseDoc(window.firebaseDB, 'permisos', registroActualId);
    await window.firebaseUpdateDoc(docRef, {
      estado: nuevoEstado
    });
    
    alert(`Estado cambiado a: ${nuevoEstado}`);
    cerrarModal();
  } catch (error) {
    console.error('Error al cambiar estado:', error);
    alert('Error al cambiar el estado');
  }
}

// ===================================
// ELIMINAR REGISTRO
// ===================================
async function eliminarRegistro(tipo) {
  if (!registroActualId) return;
  
  if (!confirm('¿Estás seguro de eliminar este registro?')) return;
  
  try {
    const coleccion = tipo === 'lesion' ? 'lesiones' : 'permisos';
    const docRef = window.firebaseDoc(window.firebaseDB, coleccion, registroActualId);
    await window.firebaseDeleteDoc(docRef);
    
    alert('Registro eliminado');
    cerrarModal();
  } catch (error) {
    console.error('Error al eliminar:', error);
    alert('Error al eliminar el registro');
  }
}

// ===================================
// CERRAR MODAL
// ===================================
function cerrarModal() {
  document.getElementById('registroModal').setAttribute('aria-hidden', 'true');
  registroActualId = null;
  tipoActual = null;
}

// ===================================
// ACTUALIZAR BADGE
// ===================================
function actualizarBadge(badgeId, cantidad) {
  const badge = document.getElementById(badgeId);
  if (badge) {
    badge.textContent = cantidad;
  }
}

// ===================================
// EXPORTAR A PDF
// ===================================
async function exportarAPDF() {
  try {
    console.log('📄 Iniciando exportación a PDF...');
    
    if (typeof window.jspdf === 'undefined') {
      alert('Error: La biblioteca jsPDF no está cargada.');
      return;
    }
    
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    
    // Logo con proporciones correctas
    try {
      const logoUrl = 'https://cdn.shopify.com/s/files/1/0763/5392/9451/files/03_TEOTIHUACAN_-_Fuerzas_Basicas.png?v=1749841591';
      // Logo más pequeño y centrado
      doc.addImage(logoUrl, 'PNG', pageWidth / 2 - 15, 10, 30, 12);
    } catch (error) {
      console.warn('No se pudo cargar el logo:', error);
    }
    
    // Título
    doc.setFontSize(18);
    doc.setTextColor(44, 62, 80);
    doc.text('Panel de Lesiones y Permisos', pageWidth / 2, 30, { align: 'center' });
    
    // Fecha
    doc.setFontSize(9);
    doc.setTextColor(107, 114, 128);
    const fecha = new Date().toLocaleString('es-MX', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    doc.text(`Exportado el: ${fecha}`, pageWidth / 2, 36, { align: 'center' });
    
    let yPos = 45;
    
    // SECCIÓN: LESIONES
    doc.setFontSize(14);
    doc.setTextColor(230, 126, 34);
    doc.text('Lesiones Registradas', 14, yPos);
    yPos += 2;
    
    if (lesionesGlobal.length > 0) {
      const dataLesiones = lesionesGlobal.map(l => [
        new Date(l.fechaRegistro).toLocaleDateString('es-MX'),
        l.nombre || 'N/A',
        l.categoria || 'N/A',
        l.tipoLesion || 'N/A',
        l.zonaAfectada || 'N/A',
        `${l.nivelDolor || 0}/10`,
        l.estado || 'activa'
      ]);
      
      doc.autoTable({
        startY: yPos,
        head: [['Fecha', 'Nombre', 'Categoría', 'Tipo', 'Zona', 'Dolor', 'Estado']],
        body: dataLesiones,
        theme: 'striped',
        headStyles: {
          fillColor: [230, 126, 34],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          fontSize: 8,
          halign: 'center'
        },
        bodyStyles: {
          fontSize: 7,
          textColor: [55, 65, 81],
          cellPadding: 3
        },
        alternateRowStyles: {
          fillColor: [249, 250, 251]
        },
        columnStyles: {
          0: { cellWidth: 22 },  // Fecha
          1: { cellWidth: 35 },  // Nombre
          2: { cellWidth: 25 },  // Categoría
          3: { cellWidth: 25 },  // Tipo
          4: { cellWidth: 30 },  // Zona
          5: { cellWidth: 15, halign: 'center' },  // Dolor
          6: { cellWidth: 20, halign: 'center' }   // Estado
        },
        margin: { left: 14, right: 14, top: 10 },
        didDrawPage: function(data) {
          // Footer de página
          doc.setFontSize(8);
          doc.setTextColor(107, 114, 128);
          const pageNumber = doc.internal.getCurrentPageInfo().pageNumber;
          const totalPages = doc.internal.getNumberOfPages();
          doc.text(
            `Página ${pageNumber} de ${totalPages}`,
            pageWidth / 2,
            pageHeight - 10,
            { align: 'center' }
          );
        }
      });
      
      yPos = doc.lastAutoTable.finalY + 20;
    } else {
      doc.setFontSize(9);
      doc.setTextColor(107, 114, 128);
      doc.text('No hay lesiones registradas', 14, yPos + 5);
      yPos += 20;
    }
    
    // Verificar si necesitamos una nueva página para permisos
    if (yPos > pageHeight - 60) {
      doc.addPage();
      yPos = 20;
    }
    
    // SECCIÓN: PERMISOS
    doc.setFontSize(14);
    doc.setTextColor(230, 126, 34);
    doc.text('Permisos Registrados', 14, yPos);
    yPos += 2;
    
    if (permisosGlobal.length > 0) {
      const dataPermisos = permisosGlobal.map(p => [
        new Date(p.fechaRegistro).toLocaleDateString('es-MX'),
        p.nombre || 'N/A',
        p.categoria || 'N/A',
        p.motivo || 'N/A',
        p.fechaInicio || 'N/A',
        p.fechaFin || 'N/A',
        p.diasPermiso || 'N/A',
        p.estado || 'pendiente'
      ]);
      
      doc.autoTable({
        startY: yPos,
        head: [['Fecha', 'Nombre', 'Categoría', 'Motivo', 'Inicio', 'Fin', 'Días', 'Estado']],
        body: dataPermisos,
        theme: 'striped',
        headStyles: {
          fillColor: [52, 152, 219],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          fontSize: 8,
          halign: 'center'
        },
        bodyStyles: {
          fontSize: 7,
          textColor: [55, 65, 81],
          cellPadding: 3
        },
        alternateRowStyles: {
          fillColor: [249, 250, 251]
        },
        columnStyles: {
          0: { cellWidth: 20 },  // Fecha
          1: { cellWidth: 30 },  // Nombre
          2: { cellWidth: 22 },  // Categoría
          3: { cellWidth: 25 },  // Motivo
          4: { cellWidth: 22 },  // Inicio
          5: { cellWidth: 22 },  // Fin
          6: { cellWidth: 12, halign: 'center' },  // Días
          7: { cellWidth: 20, halign: 'center' }   // Estado
        },
        margin: { left: 14, right: 14, top: 10 },
        didDrawPage: function(data) {
          // Footer de página
          doc.setFontSize(8);
          doc.setTextColor(107, 114, 128);
          const pageNumber = doc.internal.getCurrentPageInfo().pageNumber;
          const totalPages = doc.internal.getNumberOfPages();
          doc.text(
            `Página ${pageNumber} de ${totalPages}`,
            pageWidth / 2,
            pageHeight - 10,
            { align: 'center' }
          );
        }
      });
      
      yPos = doc.lastAutoTable.finalY + 20;
    } else {
      doc.setFontSize(9);
      doc.setTextColor(107, 114, 128);
      doc.text('No hay permisos registrados', 14, yPos + 5);
      yPos += 20;
    }
    
    // Verificar si hay espacio para el resumen
    if (yPos > pageHeight - 50) {
      doc.addPage();
      yPos = 20;
    }
    
    // Estadísticas finales en un recuadro
    doc.setDrawColor(230, 126, 34);
    doc.setLineWidth(0.5);
    doc.rect(14, yPos, pageWidth - 28, 35);
    
    yPos += 8;
    
    doc.setFontSize(12);
    doc.setTextColor(44, 62, 80);
    doc.text('Resumen General', 18, yPos);
    
    yPos += 8;
    
    doc.setFontSize(9);
    doc.setTextColor(75, 85, 99);
    
    // Columna izquierda - Lesiones
    doc.setFont(undefined, 'bold');
    doc.text('Lesiones:', 18, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(`Total: ${lesionesGlobal.length}`, 18, yPos + 5);
    doc.text(`Activas: ${lesionesGlobal.filter(l => l.estado === 'activa').length}`, 18, yPos + 10);
    doc.text(`Recuperadas: ${lesionesGlobal.filter(l => l.estado === 'recuperada').length}`, 18, yPos + 15);
    
    // Columna derecha - Permisos
    const colDerecha = pageWidth / 2 + 5;
    doc.setFont(undefined, 'bold');
    doc.text('Permisos:', colDerecha, yPos);
    doc.setFont(undefined, 'normal');
    doc.text(`Total: ${permisosGlobal.length}`, colDerecha, yPos + 5);
    doc.text(`Pendientes: ${permisosGlobal.filter(p => p.estado === 'pendiente').length}`, colDerecha, yPos + 10);
    doc.text(`Aprobados: ${permisosGlobal.filter(p => p.estado === 'aprobado').length}`, colDerecha, yPos + 15);
    
    // Guardar
    const nombreArchivo = `lesiones_permisos_${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(nombreArchivo);
    
    console.log('✅ PDF exportado:', nombreArchivo);
    alert('PDF exportado correctamente');
    
  } catch (error) {
    console.error('❌ Error al exportar PDF:', error);
    alert('Error al generar el PDF. Por favor, intenta de nuevo.');
  }
}

// ===================================
// UTILIDADES
// ===================================
function mostrarError(mensaje) {
  const tbody = document.getElementById('lesionesTabla');
  if (tbody) {
    tbody.innerHTML = `<tr><td colspan="8" class="no-registros">${mensaje}</td></tr>`;
  }
  
  const tbody2 = document.getElementById('permisosTabla');
  if (tbody2) {
    tbody2.innerHTML = `<tr><td colspan="9" class="no-registros">${mensaje}</td></tr>`;
  }
}

function ocultarPantallaCarga() {
  const loadingScreen = document.getElementById('loadingScreen');
  if (loadingScreen && !loadingScreen.classList.contains('hidden')) {
    setTimeout(() => {
      loadingScreen.classList.add('hidden');
    }, 500);
  }
}

// ===================================
// HACER FUNCIONES GLOBALES
// ===================================
window.abrirModalLesion = abrirModalLesion;
window.abrirModalPermiso = abrirModalPermiso;
window.cambiarEstadoLesion = cambiarEstadoLesion;
window.cambiarEstadoPermiso = cambiarEstadoPermiso;
window.eliminarRegistro = eliminarRegistro;
window.cerrarModal = cerrarModal;