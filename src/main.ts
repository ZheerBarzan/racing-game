import Phaser from "phaser";
import "./style.css";
import { createGameConfig } from "./phaser/config";

new Phaser.Game(createGameConfig("game"));
