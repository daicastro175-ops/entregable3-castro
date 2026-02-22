class Mueble {
    static id = 0
    constructor(nombre, precio) {
        this.id = ++Mueble.id
        this.nombre = nombre
        this.precio = precio
    }
}

const muebles = [
    new Mueble("Mesa", 25000),
    new Mueble("Silla", 8000),
    new Mueble("Sillón", 30000),
    new Mueble("Cama", 20000),
    new Mueble("Ropero", 30000),
    new Mueble ("Alacena", 15000),
    new Mueble("Mesa de Luz", 10000)
]

const contenedorProductos = document.getElementById("contenedorProductos")
const contenedorCarrito = document.getElementById("contenedorCarrito")
const resumenTotal = document.getElementById("resumenTotal")
const contenedorSucursales = document.getElementById("sucursales")
const contenedorComentarios = document.getElementById("comentarios")

// localStorage
let carritoDeCompra = []
if(localStorage.getItem("listaDeCompra")){
    carritoDeCompra = JSON.parse(localStorage.getItem("listaDeCompra"))
}

// Muestra los nuevos muebles que creemos usando el constructor (class)
function renderProducts(mueblesArray){
    if (contenedorProductos === null) return
    contenedorProductos.innerHTML = ""
    mueblesArray.forEach(mueble => {
        const card = document.createElement("div")
        card.innerHTML = `<h2>${mueble.nombre}</h2>
                            <h3>Precio: $${mueble.precio}</h3>
                            <button class="productoAgregar" id="${mueble.id}">Agregar</button>`
        contenedorProductos.appendChild(card)
    })
    agregarAlCarrito()
}

function agregarAlCarrito () {
    const addButton = document.querySelectorAll(".productoAgregar")
    addButton.forEach(button => {
        button.onclick = (e) => {
            const productId = parseInt(e.currentTarget.id)
            const selectedProduct = muebles.find(producto => producto.id == productId)
            carritoDeCompra.push(selectedProduct)
            localStorage.setItem("listaDeCompra", JSON.stringify(carritoDeCompra))
            renderCarrito()
            Toastify({
                text: `${selectedProduct.nombre} agregado al carrito, Click aquí para ver.`,
                duration: 2000,
                destination: "http://127.0.0.1:5500/carrito.html",
                gravity: "top",
                position: "left",
                style: {
                    background: "linear-gradient(to right, #c98c3d, #f5c77a)"
                }
            }).showToast()
        }
    })
}

// Muestra lo que hay en el carrito
function renderCarrito(){
    if(contenedorCarrito === null|| resumenTotal=== null) return
    contenedorCarrito.innerHTML = ""
    if(carritoDeCompra.length === 0){
        contenedorCarrito.innerHTML = "<p>Tu carrito esta vacio</p>"
        resumenTotal.textContent = "Total de tu compra: $0"
        return
    }

    let total = 0
    carritoDeCompra.forEach(producto => {
        const item = document.createElement("div")
        item.textContent = `${producto.nombre} - $${producto.precio}`
        contenedorCarrito.appendChild(item)
        total += producto.precio
    })
    resumenTotal.textContent = `Total de tu compra: $${total}`
}

// Funcion que vacia el carrito
function vaciarCarrito(){
    carritoDeCompra = []
    localStorage.removeItem("listaDeCompra")
    renderCarrito()
}
// Boton para finalizar compra
const botonFinalizar = document.getElementById("finalizarCompra")
if(botonFinalizar){
    botonFinalizar.onclick = () => {
        if(carritoDeCompra.length === 0){
            Swal.fire("Carrito vacío", "No hay productos en el carrito", "error")
        } else {
            const total = carritoDeCompra.reduce((acc,producto) => acc + producto.precio, 0)
            Swal.fire({
                title: "Compra realizada",
                html: `Gracias por su compra.<br>Total: <strong>$${total}</strong>`,
                icon: "success",
                confirmButtonText: "Aceptar"
            })
            vaciarCarrito()
        }
    }
}
// Boton para vaciar el carrito
const botonVaciar = document.getElementById("vaciarCarritoBoton")
if(botonVaciar){
    botonVaciar.onclick = () => {

        if(carritoDeCompra.length === 0){
            Swal.fire({
                icon: "info",
                title: "Carrito vacío",
                text: "El carrito ya se encuentra vacío."
            })
            return
        }
        Swal.fire({
            title: "¿Seguro que quieres vaciar el carrito?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Sí, vaciar",
            cancelButtonText: "Cancelar"
        }).then(result => {
            if(result.isConfirmed) vaciarCarrito()
        })
    }
}

// ASINCRONIA - TEMPORIZADORES (advertencia y vaciado de carrito)
let intervaloCarrito
let intervaloActivo = false
let temporizadorId

function mostrarAdvertencia() {
    return new Promise((resolve,reject) => {
        if(carritoDeCompra.length === 0){
            reject()
            return
        }
        Swal.fire({
            icon: "warning",
            title: "¡Tiempo casi expirado!",
            text: "Tu carrito se vaciará en 2 minutos si no compras",
            confirmButtonText: "Aceptar",
            allowOutsideClick: false,
            allowEscapeKey: false
        }).then(result => {
            if(result.isConfirmed) resolve()
            else reject("Advertencia cerrada")
        })
    })
}

function preguntarConservarCarrito() {
    if(carritoDeCompra.length > 0){
    Swal.fire({
        title: "Tu carrito está por expirar",
        text: "¿Quieres conservar tu carrito?",
        icon: "warning",
        showDenyButton: true,
        confirmButtonText: "Sí, conservar",
        denyButtonText: "No, vaciar"
    }).then(result => {
        if(result.isConfirmed){
            Swal.fire("Tu carrito sigue activo","", "success")
            iniciarIntervaloCarrito()
        } else if(result.isDenied){
            vaciarCarrito()
            Swal.fire("Carrito vaciado","", "info")
        }
    })
}
}

// SetTimeout - pregunta si desea conservar el carrito 10 seg dsp de la advertencia de expiracion (setInterval)
function temporizadorFinal(){
    temporizadorId = setTimeout(() => {
        preguntarConservarCarrito()
    }, 9000)
}

// SetInterval - muestra constantemente la advertencia sobre la expiracion del carrito mientras no esté vacio.
function iniciarIntervaloCarrito(){
    if(intervaloActivo) return
    intervaloActivo = true
    intervaloCarrito = setInterval(() => {
        if(carritoDeCompra.length > 0){
            clearInterval(intervaloCarrito)
            intervaloActivo = false
            mostrarAdvertencia()
                .then(() => temporizadorFinal())
                .catch(err => Swal.fire("No pudimos iniciar el intervalo!"))
        }
    }, 7000)
}

// FETCH
// RECOMENDACIONES DE CLIENTES
if(contenedorComentarios){
    fetch("https://jsonplaceholder.typicode.com/comments")
        .then(res => res.json())
        .then(data => {
            const primeros30 = data.filter(c => c.id <= 30)
            renderizarComentarios(primeros30)
        })
        .catch(err => Swal.fire("Error","No se pudieron cargar los comentarios "+err,"error"))
}

function renderizarComentarios(lista){
    lista.forEach(c => {
        const div = document.createElement("div")
        div.innerHTML = `<h4>${c.email}</h4><p>${c.body}</p>`
        contenedorComentarios.appendChild(div)
    })
}

// SUCURSALES
if(contenedorSucursales){
    fetch("./db/data.json")
        .then(res => res.json())
        .then(data => renderizarSucursales(data))
        .catch(err => Swal.fire("Error","No se pudieron cargar las sucursales: "+err,"error"))
}
function renderizarSucursales(lista){
    lista.forEach(sucursal => {
        const div = document.createElement("ul")
        div.innerHTML = `<li>${sucursal.ubicacion}</li>
                        <li>${sucursal.calle}</li>`
        contenedorSucursales.appendChild(div)
    })
}

if(contenedorProductos) renderProducts(muebles)
if(contenedorCarrito) renderCarrito()
iniciarIntervaloCarrito()