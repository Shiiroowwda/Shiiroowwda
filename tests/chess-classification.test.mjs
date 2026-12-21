import test from "node:test";
import assert from "node:assert/strict";
import { classifyMove, expectedPoints, parseMultiPvNumber } from "../chess-classification.js";

const move={from:"e2",to:"e4",color:"w",san:"e4",before:"before-fen",after:"after-fen"};

test("expected points are centred at equality",()=>{
 assert.equal(expectedPoints(0),0.5);
 assert.ok(expectedPoints(300)>0.8);
 assert.ok(expectedPoints(-300)<0.2);
});
test("the engine's exact first choice is Best unless a special condition applies",()=>{
 const r=classifyMove(move,{bestmove:"e2e4",score:{type:"cp",value:0},playedScore:0,secondScore:{type:"cp",value:-10},pv:["e2e4","e7e5"]});
 assert.equal(r.category,"Best");
});
test("a near-equal alternate move is not labelled Best",()=>{
 const r=classifyMove(move,{bestmove:"d2d4",score:{type:"cp",value:0},playedScore:-10,secondScore:{type:"cp",value:-20},pv:["d2d4","d7d5"]});
 assert.equal(r.category,"Excellent");
});
test("a best move without an offered attacked piece is not Brilliant",()=>{
 class NoAttackChess{get(){return{type:"n"}}isAttacked(){return false}move(){return{captured:undefined,to:"a8"}}}
 const sac={...move,from:"g5",to:"f7"};
 const r=classifyMove(sac,{bestmove:"g5f7",score:{type:"cp",value:0},playedScore:0,secondScore:null,pv:["g5f7","a8b8"]},NoAttackChess);
 assert.notEqual(r.category,"Brilliant");
});
test("Brilliant requires the best move to offer an attacked piece the engine declines",()=>{
 class SacrificeChess{get(){return{type:"n"}}isAttacked(){return true}move(){return{captured:undefined,to:"a8"}}}
 const sac={...move,from:"g5",to:"f7"};
 const r=classifyMove(sac,{bestmove:"g5f7",score:{type:"cp",value:0},playedScore:0,secondScore:null,pv:["g5f7","a8b8"]},SacrificeChess);
 assert.equal(r.category,"Brilliant");
});
test("Brilliant is rejected if the engine takes the offered piece",()=>{
 class AcceptedChess{get(){return{type:"n"}}isAttacked(){return true}move(){return{captured:"n",to:"f7"}}}
 const sac={...move,from:"g5",to:"f7"};
 const r=classifyMove(sac,{bestmove:"g5f7",score:{type:"cp",value:0},playedScore:0,secondScore:null,pv:["g5f7","a8f7"]},AcceptedChess);
 assert.notEqual(r.category,"Brilliant");
});


test("MultiPV parser distinguishes the engine's first and second lines",()=>{
 assert.equal(parseMultiPvNumber("info depth 12 multipv 1 score cp 34 pv e2e4 e7e5"),1);
 assert.equal(parseMultiPvNumber("info depth 12 multipv 2 score cp 12 pv d2d4 d7d5"),2);
});
test("MultiPV parser defaults safely when the field is missing and ignores case",()=>{
 assert.equal(parseMultiPvNumber("info depth 8 score cp 0 pv e2e4"),1);
 assert.equal(parseMultiPvNumber("INFO DEPTH 8 MULTIPV 3 SCORE CP 0 pv e2e4"),3);
});
