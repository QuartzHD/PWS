// defining elements
const playButton = document.getElementById("playButton");
const pauseButton = document.getElementById("pauseButton");
const faMinFreqInput = document.getElementById("faInputLeft");
const faMaxFreqInput = document.getElementById("faInputRight");
const faInputButton = document.getElementById("faInputButton");

const ocBackGround = document.getElementById("ocBackGround");
const ocForeGround = document.getElementById("ocForeGround");
const ocBg = ocBackGround.getContext("2d");
const ocFg = ocForeGround.getContext("2d");

const wfBackGround = document.getElementById("wfBackGround");
const wfForeGround = document.getElementById("wfForeGround");
const wfYAxis = document.getElementById("wfYAxis");
const wfXAxis = document.getElementById("wfXAxis");
const wfBg = wfBackGround.getContext("2d");
const wfFg = wfForeGround.getContext("2d");
const wfDataX = wfXAxis.getContext("2d");
const wfDataY = wfYAxis.getContext("2d");

const faBackGround = document.getElementById("faBackGround");
const faForeGround = document.getElementById("faForeGround");
const faXAxis = document.getElementById("faXAxis");
const faYAxis = document.getElementById("faYAxis");
const faBg = faBackGround.getContext("2d");
const faFg = faForeGround.getContext("2d");
const faDataX = faXAxis.getContext("2d");
const faDataY = faYAxis.getContext("2d");

// audio context init
const aCtx = new AudioContext();
const audioFile = new Audio("Sounds/Cycles.mp3");
const track = aCtx.createMediaElementSource(audioFile);
const aNode = aCtx.createAnalyser();
const oscNode = aCtx.createOscillator();
const biqNode = aCtx.createBiquadFilter();

biqNode.type = "bandpass";
biqNode.Q.setValueAtTime(5, aCtx.currentTime);
biqNode.frequency.setValueAtTime(2000, aCtx.currentTime);

oscNode.type = "sine";
oscNode.frequency.setValueAtTime(100, aCtx.currentTime);
oscNode.start();
oscNode.connect(aNode).connect(aCtx.destination);

aNode.fftSize = 16384;
const bufferLength = aNode.fftSize;
const f32Array = new Float32Array(bufferLength);

faInputButton.addEventListener("click", () => {
    if(!faMinFreqInput.value || !faMaxFreqInput.value) {
        console.log("Please enter values.");
        return;
    }

    if(+faMinFreqInput.value >= +faMaxFreqInput.value) {
        console.log("minInput: " + faMinFreqInput.value);
        console.log("maxInput: " + faMaxFreqInput.value);
        console.log("Invalid values.");
        return;
    }
    minFreq = +faMinFreqInput.value;
    maxFreq = +faMaxFreqInput.value;
})

playButton.addEventListener("click", () => {
    audioFile.play();
    if(aCtx.state === "suspended") {
        aCtx.resume();
    } else if(!audioFile.ended && aCtx.state === "running") {
        console.log("Already playing ts.");
        console.log("Currenttime: " + aCtx.currentTime);
    }
})

audioFile.addEventListener("ended", () => {
    console.log("Audio file ended.");
    aCtx.suspend();
})

pauseButton.addEventListener("click", () => {
    audioFile.pause();
    if(!(aCtx.state === "suspended")) {
        aCtx.suspend();
    } else {
        console.log("Already paused ts.")
    }
})

// on audio load
audioFile.addEventListener("loadedmetadata", () => {
    console.log("Duration: " + audioFile.duration + " seconds");
    console.log("fftSize :" + aNode.fftSize);
    console.log("minDecibels: " + aNode.minDecibels);
    console.log("maxDecibels: " + aNode.maxDecibels);
    requestAnimationFrame(oscillate); // momenteel zit getFloatTimeDomainData hierin
    requestAnimationFrame(waveform);
    requestAnimationFrame(frequencies);

    const roundedDuration = audioFile.duration.toFixed(2);
    const durationTextData = wfDataX.measureText(roundedDuration);
    wfDataX.fillText(roundedDuration, wfForeGround.width - durationTextData.width, 10);

})



// oscillator
ocFg.translate(0, 150);

// made this one with help of chat
function osListener() {
    if(aCtx.state === "running") {
            window.requestAnimationFrame(oscillate)
            aCtx.removeEventListener("statechange", osListener);
            console.log("removed os listener. State quickly turns to suspended at start, normal.");
    }
}

function oscillate() {
    // ocFg.save();
    ocFg.fillStyle = "rgb(255, 255, 255)";
    ocFg.strokeStyle = "rgb(255, 255, 255)";
    aNode.getFloatTimeDomainData(f32Array);
    var v = f32Array[1];
    ocFg.beginPath();
    ocFg.moveTo(0,0);
    var points = 100;
 
    for(let i = 0; i <= 100; i += 1) {
        // ocFg.fillRect((300/10) * i, 1, 10, f32Array[i * 100] * 100);
        // setTimeout(function() {ocFg.clearRect((300/10) * i, 1, 10, f32Array[i * 100] * 100)}, 100);
        ocFg.clearRect(0, 0, 500, -300);
        ocFg.clearRect(0, 0, 500, 300);
        ocFg.lineTo((500/points) * i, f32Array[i * 10] * 100);
        ocFg.stroke();
    }
    ocFg.closePath;

    if(!audioFile.ended && aCtx.state !== "suspended") {
        window.requestAnimationFrame(waveform);
    } else if(aCtx.state === "suspended") {
        aCtx.addEventListener("statechange", osListener)
    } else {
        console.log("Audio ended, terminating.");
    }

}

// waveform view
// made this one with help of chat
function wfListener() {
    if(aCtx.state == "running") {
            window.requestAnimationFrame(waveform)
            aCtx.removeEventListener("statechange", wfListener);
    }
}
function waveform() {
    wfFg.fillStyle = "rgb(255, 255, 255)";
    var sum = 0;
    // voor het geval ik gemiddelde wil gebruiken voor uitwijking
    for(i = 0; i < f32Array.length; i++) {
        sum += f32Array[i];
    }
    wfFg.fillRect((wfBackGround.width/audioFile.duration)*audioFile.currentTime, 0, 1, f32Array[1] * 200);

    if(!audioFile.ended && aCtx.state !== "suspended") {
        window.requestAnimationFrame(frequencies);
    } else if(aCtx.state === "suspended") {
        aCtx.addEventListener("statechange", wfListener);
    } else {
        console.log("WaveForm got that too, terminating.");
    }
}

// frequency view
let minFreq = 0;
let maxFreq = 4000; //(aCtx.sampleRate/2);
const steps = 10;
const freqArray = new Uint8Array(aNode.frequencyBinCount);
function frequencies() {
    aNode.getByteFrequencyData(freqArray);
    faFg.fillStyle = "rgb(255, 255, 255)";
    faFg.clearRect(0, 0, 500, 150);
    faFg.clearRect(0, 0, 500, -150);
    faDataX.clearRect(0, 0, 600, 30)
    faDataX.fillText("frequenties ->", 450, 25)

    for(let i = 0; i <= steps; i++) {
        const numToDisplay = parseInt(minFreq) + parseInt((((maxFreq-minFreq)/steps) * i));
        faDataX.fillText(numToDisplay, (faBackGround.width)/steps * i, 10);
    }
    
    const indexOfMaxFreq = Math.round(maxFreq/(24000/freqArray.length)); // 102
    const indexOfMinFreq = Math.round(minFreq/(24000/freqArray.length)); // 68
    
    const amountOfFreqsInDomain = indexOfMaxFreq - indexOfMinFreq; // 34
    
    let drawIndex = 0;
    for(let i = indexOfMinFreq; i <= indexOfMaxFreq; i++) {
        faFg.fillRect(((faBackGround.width/amountOfFreqsInDomain) * drawIndex), 0, 5, -freqArray[i] * 0.3);
        drawIndex += 1;
    }

    window.requestAnimationFrame(oscillate);
}

// drawing axis
ocBg.translate(0, 150);
wfFg.translate(0, 150);
wfDataY.translate(0, 150);
faBg.translate(0, 300);
faFg.translate(0, 150);
faDataY.translate(0, 150);
function drawAxis() {
    ocBg.strokeStyle = "rgb(255, 255, 255)";
    ocBg.beginPath();
    ocBg.moveTo(0, 0);
    ocBg.lineTo(ocBackGround.width, 0);
    ocBg.closePath();
    ocBg.stroke();
    // ocBg.save();

    wfFg.strokeStyle = "rgb(255, 255, 255)";
    wfFg.beginPath();
    wfFg.moveTo(0, 0);
    wfFg.lineTo(wfBackGround.width, 0);
    wfFg.closePath();
    wfFg.stroke();
    wfDataY.fillStyle = "rgb(255, 255, 255)";
    wfDataX.fillStyle = "rgb(255, 255, 255)";
    wfDataY.fillText((1 * 0.2), 20, -140); // vermenigvuldigen met 200 want met die waarde vermenigvuldigen de y-waarde van de balk win waveform()
    wfDataY.fillText((-1 * 0.2), 17, 150); // same here
    wfDataY.fillText(0, 28, 0);

    faBg.strokeStyle = "rgb(255, 255, 255)";
    faBg.beginPath();
    faBg.moveTo(0, 0);
    faBg.lineTo(faBackGround.width, 0);
    faBg.closePath();
    faBg.stroke();

    faDataX.fillStyle = "rgb(230, 29, 29)";
    faDataY.fillStyle = "rgb(230, 29, 29)";
}
drawAxis();

console.log(aCtx.sampleRate)
