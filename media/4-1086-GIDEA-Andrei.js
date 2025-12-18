const canvas = document.getElementById("zonaDesen");
const ctx = canvas.getContext("2d");
const inputImagine = document.getElementById("inputImagine");
const btnSalvare = document.getElementById("btnSalvare");

let img = null;
let canvasOriginal = null;

// =======================
// PARAMETRI EFECTE
// =======================
const params = {
    grayscale: 0,
    sepia: 0,
    invert: 0,
    rio: 0,
    luminozitate: 0,
    exposure: 0,
    tint: 0,
    hue: 0
};

// =======================
// SELECTIE
// =======================
let selectie = null;
let isSelecting = false;
let startX = 0, startY = 0;
let isMoving = false;
let moveOffsetX = 0, moveOffsetY = 0;


// clamp-----------------------------------------------------------------------------------

function clamp(v) { return Math.max(0, Math.min(255, v)); }


// INCARCARE IMAGINE-------------------------------------------------------------------------------------------------------------

inputImagine.addEventListener("change", function(e) {
    const fisier = e.target.files[0];
    if (!fisier) return;

    const reader = new FileReader();
    reader.onload = function(ev) {
        img = new Image();
        img.onload = function() {
            canvas.width = img.width;
            canvas.height = img.height;
            ctx.drawImage(img, 0, 0);

            canvasOriginal = document.createElement("canvas");
            canvasOriginal.width = img.width;
            canvasOriginal.height = img.height;
            canvasOriginal.getContext("2d").drawImage(img, 0, 0);

            selectie = { x: 0, y: 0, width: canvas.width, height: canvas.height };
            redraw();
        };
        img.src = ev.target.result;
    };
    reader.readAsDataURL(fisier);
});


// REDRAW ------------------------------------------------------------------------------------------------------------------------------------

function redraw(showSelection = true) {
    if (!canvasOriginal) return;
    ctx.drawImage(canvasOriginal, 0, 0);

    if (!selectie) return;

    let imageData = ctx.getImageData(selectie.x, selectie.y, selectie.width, selectie.height);
    let data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {
        let r = data[i], g = data[i+1], b = data[i+2];

        if (params.grayscale) { const gri = (r+g+b)/3; r=g=b=gri; }
        if (params.sepia) { const nr=0.393*r+0.769*g+0.189*b; const ng=0.349*r+0.686*g+0.168*b; const nb=0.272*r+0.534*g+0.131*b; r=nr; g=ng; b=nb; }
        if (params.invert) { r=255-r; g=255-g; b=255-b; }
        if (params.rio) { r+=30; g+=10; b-=20; }

        r = clamp(r + Number(params.luminozitate));
        g = clamp(g + Number(params.luminozitate));
        b = clamp(b + Number(params.luminozitate));

        const factor = 1 + params.exposure/100;
        r = clamp(r*factor); g = clamp(g*factor); b = clamp(b*factor);

        r = clamp(r + Number(params.tint));
        g = clamp(g - Number(params.tint));

        const rad = params.hue*Math.PI/180;
        const nr2 = r*Math.cos(rad) - g*Math.sin(rad);
        const ng2 = r*Math.sin(rad) + g*Math.cos(rad);
        r = clamp(nr2); g = clamp(ng2);

        data[i] = r;
        data[i+1] = g;
        data[i+2] = b;
    }

    ctx.putImageData(imageData, selectie.x, selectie.y);

    if (showSelection) drawSelection();
}


// SELECTIE------------------------------------------------------------------------------------------------------------------------------------

canvas.addEventListener("mousedown", (e) => {
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    if (e.shiftKey && insideSelection(mouseX, mouseY)) {
        isMoving = true;
        moveOffsetX = mouseX - selectie.x;
        moveOffsetY = mouseY - selectie.y;
    } else {
        isSelecting = true;
        startX = mouseX;
        startY = mouseY;
    }
});

canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    if (isSelecting) {
        selectie.x = Math.min(startX, mouseX);
        selectie.y = Math.min(startY, mouseY);
        selectie.width = Math.abs(mouseX - startX);
        selectie.height = Math.abs(mouseY - startY);
        redraw();
    }

    if (isMoving) {
        selectie.x = mouseX - moveOffsetX;
        selectie.y = mouseY - moveOffsetY;
        redraw();
    }
});

canvas.addEventListener("mouseup", () => {
    isSelecting = false;
    isMoving = false;
});


// VERIFICA DACA MOUSE E IN SELECTIE------------------------------------------------------------------------------------------------------------------------------------

function insideSelection(x, y) {
    return x >= selectie.x && x <= selectie.x + selectie.width &&
           y >= selectie.y && y <= selectie.y + selectie.height;
}


// DESENARE SELECTIE------------------------------------------------------------------------------------------------------------------------------------

function drawSelection() {
    if (!selectie) return;
    ctx.save();
    ctx.strokeStyle = "red";
    ctx.lineWidth = 2;
    ctx.setLineDash([6]);
    ctx.strokeRect(selectie.x, selectie.y, selectie.width, selectie.height);
    ctx.restore();
}


// CROP------------------------------------------------------------------------------------------------------------------------------------

function cropSelection() {
    if (!selectie) return;
    const origCtx = canvasOriginal.getContext("2d");
    const cropped = origCtx.getImageData(selectie.x, selectie.y, selectie.width, selectie.height);

    canvas.width = selectie.width;
    canvas.height = selectie.height;

    canvasOriginal.width = canvas.width;
    canvasOriginal.height = canvas.height;
    canvasOriginal.getContext("2d").putImageData(cropped, 0, 0);

    selectie = { x: 0, y: 0, width: canvas.width, height: canvas.height };
    redraw();
}


// STERGERE ------------------------------------------------------------------------------------------------------------------------------------

function clearSelection() {
    if (!selectie) return;

   
    redraw(false);

    const origCtx = canvasOriginal.getContext("2d");
    origCtx.fillStyle = "white";
    origCtx.fillRect(selectie.x, selectie.y, selectie.width, selectie.height);

    
    redraw();
}


// TOGGLE EFECTE------------------------------------------------------------------------------------------------------------------------------------

function toggleEffect(name) {
    params[name] = params[name] ? 0 : 1;
    redraw();
}


// APLICARE PARAMETRII!------------------------------------------------------------------------------------------------------------------------------------

function setParam(name, value) {
    params[name] = value;
    redraw();
}


// Legam input-urile de slidere------------------------------------------------------------------------------------------------------------------------------------

document.getElementById("sliderLuminozitate").addEventListener("input", e=>{
    setParam("luminozitate", Number(e.target.value));
});
document.getElementById("sliderExposure").addEventListener("input", e=>{
    setParam("exposure", Number(e.target.value));
});
document.getElementById("sliderTint").addEventListener("input", e=>{
    setParam("tint", Number(e.target.value));
});
document.getElementById("sliderHue").addEventListener("input", e=>{
    setParam("hue", Number(e.target.value));
});


// SALVARE------------------------------------------------------------------------------------------------------------------------------------

btnSalvare.addEventListener("click", function() {
    const link = document.createElement("a");
    link.download = "imagine_editata.png";
    link.href = canvas.toDataURL();
    link.click();
});


// APLICA SELECTIA------------------------------------------------------------------------------------------------------------------------------------

function aplicaSelectia() {
    if (!selectie) return;

    //Ascundem highlight-ul rosu inainte de aplicarea efectelr
    redraw(false);

    const origCtx = canvasOriginal.getContext("2d");
    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = selectie.width;
    tempCanvas.height = selectie.height;
    const tempCtx = tempCanvas.getContext("2d");

    const imageData = ctx.getImageData(selectie.x, selectie.y, selectie.width, selectie.height);
    tempCtx.putImageData(imageData, 0, 0);

    origCtx.drawImage(tempCanvas, selectie.x, selectie.y);

    // reset parametrii efecte
    params.grayscale = 0;
    params.sepia = 0;
    params.invert = 0;
    params.rio = 0;
    params.luminozitate = 0;
    params.exposure = 0;
    params.tint = 0;
    params.hue = 0;

    //aplicam inapoi linia rosie dupa aplicare!
    redraw();
}

const dropZone = document.getElementById("dropZone");

// Click pe dropZone deschide file input------------------------------------------------------------------------------------------------------------------------------------
dropZone.addEventListener("click", () => inputImagine.click());

// Drag drop
dropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropZone.classList.add("dragover");
});
dropZone.addEventListener("dragleave", () => dropZone.classList.remove("dragover"));
dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropZone.classList.remove("dragover");

    const files = e.dataTransfer.files;
    if (files.length > 0) {
        inputImagine.files = files; 
        inputImagine.dispatchEvent(new Event('change'));
    }
});
