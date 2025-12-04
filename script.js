(function () {
  const container = document.createElement("div");
  container.classList.add("container");
  document.body.append(container);

  const canvasWrapper = document.createElement("div");
  canvasWrapper.classList.add("canvas-wrapper");
  container.append(canvasWrapper);

  const menu = document.createElement("div");
  menu.classList.add("menu");
  menu.insertAdjacentHTML(
    "afterbegin",
    '<div class = "menu__item" id="shuffle">Shuffle and start</div><div class = "menu__item" id="stop">Stop</div><div class = "menu__item" id="save">Save</div><div class = "menu__item" id="result">Result</div>'
  );
  canvasWrapper.append(menu);

  const counter = document.createElement("div");
  counter.classList.add("counter");
  counter.insertAdjacentHTML(
    "afterbegin",
    '<div class = "menu--counter">Movies:&nbsp</div><div class = "menu--counter--value" id="movies--value">0</div><div class = "menu--counter">Time:&nbsp</div><div class = "menu--counter--value" id="timer">00:00</div>'
  );
  canvasWrapper.append(counter);

  const canvas = document.createElement("canvas");
  canvas.classList.add("canvas");
  canvas.setAttribute("id", "canvas");
  canvas.innerText = "The Gem puzzle";

  canvasWrapper.append(canvas);

  const currentOption = document.createElement("div");
  currentOption.classList.add("current-options");
  currentOption.innerText = "Frame size:  4x4";
  canvasWrapper.append(currentOption);

  const options = document.createElement("div");
  options.classList.add("options");

  const list = document.createElement("ul");
  list.classList.add("options-list");
  let listItem = document.createElement("li");
  listItem.innerHTML = "Other size: ";
  listItem.classList.add("listItem-item");
  listItem.setAttribute("id", 0);
  list.append(listItem);
  for (let i = 1; i < 7; i++) {
    listItem = document.createElement("li");
    listItem.innerHTML = `${i + 2} x ${i + 2}`;
    listItem.setAttribute("id", i + 2);
    listItem.classList.add("listItem");
    list.append(listItem);
  }
  options.append(list);
  canvasWrapper.append(options);

  const sound = document.createElement("div");
  sound.classList.add("sound");
  sound.insertAdjacentHTML(
    "afterbegin",
    '<input type="checkbox" id="sound" name="sound"><label for="sound">Sound</label>'
  );
  canvasWrapper.append(sound);

  const audioList = document.createDocumentFragment();
  const audioPath = "./sound/";
  let audios = [
    { file: "click.mp3", name: "click" },
    { file: "win.mp3", name: "win" },
  ];
  audios.forEach((item) => {
    const audioItem = document.createElement("audio");
    audioItem.setAttribute("src", audioPath + item.file);
    audioItem.setAttribute("id", item.name);
    audioList.appendChild(audioItem);
  });
  canvasWrapper.append(audioList);
})();

class GamePuzzle {
  constructor(dimension) {
    this.resizeCanvas();
    this.canvas = document.querySelector("canvas");
    this.dimension = dimension;
    this.cellCount = Math.pow(this.dimension, 2);
    this.ctx = this.canvas.getContext("2d");
    this.width = parseInt(this.canvas.width) / dimension;
    this.height = parseInt(this.canvas.height) / dimension;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.width);
    this.winValues = this.getWinValues();
    this.interval = null;
    this.clock = document.getElementById("timer");
    this.clicksCunt = document.getElementById("movies--value");
    if (localStorage.getItem("timer")) {
      this.timer = JSON.parse(localStorage.getItem("timer"));
      this.getTimer();
    } else {
      this.timer = 0;
    }
    if (localStorage.getItem("clicks")) {
      this.clicks = JSON.parse(localStorage.getItem("clicks"));
      this.clicksCunt.innerText = this.clicks;
    } else {
      this.clicks = 0;
    }
    this.best = [];
    this.sound = document.getElementById("sound").checked;
  }

  getStartPosition() {
    let value = 0;
    let arr = [];

    for (let i = 0; i < this.cellCount; i++) {
      arr[i] = value;
      value++;
    }

    for (let i = this.cellCount - 1; i > 0; i--) {
      let j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }

    const startPosition = [];

    let k = 0;
    for (let i = 0; i < this.dimension; i++) {
      startPosition[i] = [];
      for (let j = 0; j < this.dimension; j++) {
        startPosition[i][j] = arr[k];
        k++;
      }
    }
    if (this.isSolvable(startPosition)) {
      return startPosition;
    } else {
      return this.getStartPosition();
    }
  }

  move(x, y, gamePosition) {
    if (
      ((x - 1 == this.zeroX || x + 1 == this.zeroX) && y == this.zeroY) ||
      ((y - 1 == this.zeroY || y + 1 == this.zeroY) && x == this.zeroX)
    ) {
      gamePosition[this.zeroY][this.zeroX] = gamePosition[y][x];
      gamePosition[y][x] = 0;
      this.draw(gamePosition);
      this.clicks++;
      this.playSound("click");
    }
    this.clicksCunt.innerText = this.clicks;
  }

  draw(gamePosition) {
    this.resizeCanvas();
    this.ctx.font = "bold " + this.width / 2 + "px Sans";
    this.ctx.textAlign = "center";
    this.ctx.textBaseline = "middle";
    const color1 = "white";
    const color2 = "orange";
    let ctxColor;
    let textColor;
    for (let i = 0; i < this.dimension; i++) {
      for (let j = 0; j < this.dimension; j++) {
        if (gamePosition[i][j] > 0) {
          if (gamePosition[i][j] % 2 === 0) {
            ctxColor = color1;
            textColor = color2;
          } else {
            ctxColor = color2;
            textColor = color1;
          }
          this.ctx.fillStyle = ctxColor;
          this.ctx.fillRect(
            j * this.width + 2,
            i * this.height + 2,
            this.width - 4,
            this.height - 4
          );

          this.ctx.fillStyle = textColor;
          this.ctx.fillText(
            gamePosition[i][j],
            j * this.width + this.width / 2,
            i * this.width + this.width / 2
          );
        } else {
          this.zeroX = j;
          this.zeroY = i;
          this.ctx.clearRect(
            j * this.width + 2,
            i * this.height + 2,
            this.width - 4,
            this.height - 4
          );
        }
      }
    }
  }

  isWin(gamePosition) {
    let res = true;
    for (let i = 0; i < this.dimension; i++) {
      for (let j = 0; j < this.dimension; j++) {
        if (this.winValues[i][j] !== gamePosition[i][j]) {
          return false;
        }
      }
    }
    this.stopTimer();
    return res;
  }

  getWinValues() {
    let value = 1;
    const end = this.dimension - 1;
    const matrix = [];
    for (let i = 0; i <= end; i++) {
      matrix[i] = [];
      for (let j = 0; j <= end; j++) {
        matrix[i][j] = value;
        value++;
      }
    }
    matrix[end][end] = 0;
    return matrix;
  }

  getInvCount(arr) {
    let inv_count = 0;
    const dimension = this.dimension;
    console.log(arr);
    for (let i = 0; i < dimension; i++) {
      for (let j = 0; j < i; j++) {
        if (arr[j][i] > 0 && arr[j][i] > arr[i][j]) {
          inv_count += 1;
        }
      }
    }
    for (let i = 0; i < dimension; i++) {
      for (let j = 0; j < dimension; j++) {
        if (arr[j][i] === 0) {
          let taxi = this.dimension - (i + 1) + (this.dimension - (j + 1));
          inv_count += taxi;          
        }
      }
    }
    return inv_count;
  }

  isSolvable(arr) {
    let invCount = this.getInvCount(arr);
    return invCount % 2 === 0;
  }

  resizeCanvas() {
    const container = document.querySelector(".container");
    const displayWidth = container.clientWidth;
    const displayHeight = container.clientHeight;
    const minContainerSize = Math.floor(
      Math.min(displayWidth, displayHeight, 600)
    );
    const needResize = 600 > minContainerSize;
    if (needResize) {
      const newSize = minContainerSize / this.dimension;
      this.width = newSize;
      this.height = newSize;
      const canvas = document.querySelector(".canvas");
      canvas.setAttribute("width", `${minContainerSize}px`);
      canvas.setAttribute("height", `${minContainerSize}px`);
    }
    return needResize;
  }

  startTimer() {
    this.interval = setInterval(() => {
      this.timer++;
      this.getTimer();
    }, 1000);
  }

  getTimer() {
    let time = new Date(2022, 0, 1, 0, 0, this.timer);
    let min =
      time.getMinutes() < 10
        ? "0" + time.getMinutes().toString()
        : time.getMinutes();
    let sec =
      time.getSeconds() < 10
        ? "0" + time.getSeconds().toString()
        : time.getSeconds();

    this.clock.innerHTML = ` ${min}:${sec}`;
  }

  stopTimer() {
    clearInterval(this.interval);
    this.interval = null;
  }

  clearTimer() {
    this.clock.innerText = ` 00:00`;
  }

  clearClicksCunt() {
    this.clicks = 0;
    this.clicksCunt.innerText = "0";
  }

  save(gamePosition) {
    localStorage.setItem("gamePosition", JSON.stringify(gamePosition));
    localStorage.setItem("timer", parseInt(this.timer));
    localStorage.setItem("clicks", parseInt(this.clicks));
    localStorage.setItem("dimension", parseInt(this.dimension));
    this.stopTimer();
  }
  removeSave() {
    localStorage.removeItem("gamePosition");
    localStorage.removeItem("timer");
    localStorage.removeItem("clicks");
    localStorage.removeItem("dimension");
  }

  result() {
    let message;
    if (localStorage.getItem("best")) {
      this.best = JSON.parse(localStorage.getItem("best"));
    }
    if (this.best.length === 0) {
      message = "You haven't won yet. Play more!";
    } else {
      message = `Top ${this.best.length} results :`;
      this.best.forEach(function (item, i) {
        message = message + "\n" + `${i + 1}. ${item} clicks;`;
      });
    }
    console.log(message);
    alert(message);
  }
  playSound(name) {
    if (this.sound) {
      const audio = document.getElementById(name);
      audio.currentTime = 0;
      audio.play();
    }
  }
}

window.onload = function () {
  const container = document.querySelector(".container");
  let dimension = 4;
  let gamePosition;

  if (localStorage.getItem("dimension")) {
    dimension = JSON.parse(localStorage.getItem("dimension"));
  }
  let newGame = new GamePuzzle(dimension);

  if (localStorage.getItem("gamePosition")) {
    gamePosition = JSON.parse(localStorage.getItem("gamePosition"));
  } else {
    gamePosition = newGame.getStartPosition();
  }
  newGame.draw(gamePosition);

  newGame.canvas.addEventListener("mouseup", function (e) {
    let x = Math.trunc((e.pageX - newGame.canvas.offsetLeft) / newGame.width);
    let y = Math.trunc((e.pageY - newGame.canvas.offsetTop) / newGame.height);
    newGame.move(x, y, gamePosition);
    if (newGame.interval === null) {
      newGame.startTimer();
    }
  });

  newGame.canvas.addEventListener("click", function (e) {
    if (newGame.isWin(gamePosition)) {
      if (localStorage.getItem("best")) {
        newGame.best = JSON.parse(localStorage.getItem("best"));
      }
      newGame.best.push(newGame.clicks);
      newGame.best.sort((a, b) => a - b).slice(0, 10);
      localStorage.setItem("best", JSON.stringify(newGame.best));
      newGame.playSound("win");
      alert(
        `Hooray! You solved the puzzle in ${newGame.clock.innerHTML} and ${newGame.clicks} moves!`
      );
    }
  });

  document.querySelector("ul").addEventListener("mousedown", function (e) {
    const option = e.target.closest("li");
    const optionID = option.getAttribute("id");
    const currentOption = document.querySelector(".current-options");
    currentOption.innerText = `Frame size:  ${optionID}x${optionID}`;
    const newDimension = parseInt(optionID);
    newGame.stopTimer();
    if (newDimension !== newGame.dimension) {
      newGame.removeSave();
    }
    newGame = new GamePuzzle(newDimension);
    gamePosition = newGame.getStartPosition();
    newGame.draw(gamePosition);
    newGame.clearTimer();
    newGame.clearClicksCunt();
  });

  const ro = new ResizeObserver(function (container) {
    let displayWidth = container.clientWidth;
    let displayHeight = container.clientHeight;
    let minContainerSize = Math.floor(Math.min(displayWidth, displayHeight));
    let needResize = 600 > minContainerSize;
    if (needResize) {
      newGame.draw(gamePosition);
    }
  });
  ro.observe(container);

  document.getElementById("shuffle").addEventListener("click", function (e) {
    newGame.stopTimer();
    newGame.removeSave();
    const dimension = newGame.dimension;
    newGame = new GamePuzzle(dimension);
    gamePosition = newGame.getStartPosition();
    newGame.draw(gamePosition);
    newGame.clearTimer();
    newGame.clearClicksCunt();
  });

  document.getElementById("stop").addEventListener("click", function (e) {
    newGame.stopTimer();
  });

  document.getElementById("save").addEventListener("click", function (e) {
    newGame.save(gamePosition);
  });

  document.getElementById("result").addEventListener("click", function (e) {
    newGame.result();
  });

  document.getElementById("sound").addEventListener("click", function (e) {
    newGame.sound = e.currentTarget.checked;
  });
};
