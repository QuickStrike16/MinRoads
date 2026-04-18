const utils = require('utils');

const roomLogic = {
    run: function(roomN, isLast) {

        if(Game.flags['Control'].memory.rooms[roomN].addedRoom == undefined){
            Game.flags['Control'].memory.rooms[roomN].addedRoom = utils.getRoomsInRange(roomN, 2);
            Game.flags['Control'].memory.rooms[roomN].counting = 0;
        }
        
        let spawnIn = Game.spawns['Spawn1'];

        if(spawnIn.energy > 49){
            if(spawnIn.spawning == null){
                let thisRoom = Game.flags['Control'].memory.rooms[roomN].addedRoom.splice(0,1);
                spawnIn.spawnCreep([MOVE], thisRoom + '-' + Game.flags['Control'].memory.rooms[roomN].counting);
                Game.flags['Control'].memory.rooms[roomN].counting = Game.flags['Control'].memory.rooms[roomN].counting + 1;
                Game.flags['Control'].memory.rooms[roomN].addedRoom.push(thisRoom);
            }
        }

        for(let creep in Game.creeps){
            let tempCreep = Game.creeps[creep];
            if(tempCreep.ticksToLive != undefined){
                let tempPos = new RoomPosition(25,25,tempCreep.name.split('-')[0]);
                
                if(tempPos.getRangeTo(tempCreep) > 10){
                    tempCreep.moveTo(tempPos);
                }
            }
        }
        
        //let tempMap = utils.generateHeatMap(Game.flags['start'].pos, 0, 0);
        //utils.visualizeTerrainArray(roomN, tempMap[0], [25,25]);

        utils.displayPaths(roomN);
        if(Game.flags['Control'].memory.rooms[roomN].upDateMap != undefined){
            utils.updatePaths(roomN, true);
        }

        if(Object.keys(Game.flags['Control'].memory.rooms[roomN].sources).length < 8){
            let nextSource = utils.lowestSourceInRange(roomN, 1);
            if(nextSource != false){
                if(Game.cpu.bucket > 600){
                    utils.addSource(roomN, nextSource, 50);
                    console.log(Game.cpu.getUsed());
                }
            }
        }

        //let tempMap = utils.getRoomMap(roomN);
        //utils.visualizeTerrainArray(roomN, tempMap, [25,25]);

        return;
        let bestSource = null;
        let lowestNumber = 1000;
        for(let posSource in Game.flags['Control'].memory.rooms[roomN].posSources){
            let tempDist = Game.flags['Control'].memory.rooms[roomN].posSources[posSource].distance;
            if(tempDist < lowestNumber){
                lowestNumber = tempDist;
                bestSource = posSource;
            }
        }

        utils.displayPaths(roomN);

        if(bestSource != null){
            let tempAdded = Game.flags['Control'].memory.rooms[roomN].sources;
            let tempMap = [];
            if(tempAdded == undefined){
                tempMap = utils.addSource(roomN, bestSource, false, 50);
            }
            else if(Object.keys(tempAdded).length < 3){
                tempMap = utils.addSource(roomN, bestSource, false, 50);
            }
        }

        //let tempMap = utils.generateHeatMap(new RoomPosition(1,29,'W2S26'), spawnIn.pos, false);
        //utils.visualizeTerrainArray(spawnIn.pos.roomName, tempMap[0], tempMap[1]);
    }
}

module.exports = roomLogic;