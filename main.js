const utils = require('utils');
const roomLogic = require('roomLogic');

module.exports.loop = function () {
    if(0 == Object.keys(Game.flags).length){//Object.keys(Game.flags).length
        Memory.flags = {};
        Memory.creeps = {};
        Object.values(Game.rooms)[0].createFlag(1, 1, 'Control');

        Game.flags['Control'].memory = {
            rooms: {},
            maps: {}
        }

        Game.flags['Control'].memory.rooms[Object.values(Game.rooms)[0].name] = {
            sources: {},
            stage: [0,300],
            spawns: {}
        };

        utils.getRoomTerrain(Object.values(Game.rooms)[0].name);
        Game.flags['Control'].memory.maps[Object.values(Game.rooms)[0].name].sources = utils.getRoomSources(Object.values(Game.rooms)[0].name);

        let SpawnIn = Object.values(Game.rooms)[0].find(FIND_MY_SPAWNS)[0];
        let tempMap = utils.getRoomMap(SpawnIn.pos.roomName); 
        tempMap[SpawnIn.pos.x][SpawnIn.pos.y] = 13;
        utils.setRoomMap(SpawnIn.pos.roomName, tempMap);
        Game.flags['Control'].memory.rooms[Object.values(Game.rooms)[0].name].center = [SpawnIn.pos.x, SpawnIn.pos.y];
        utils.calSourcesForRoom(SpawnIn.pos, Object.values(Game.rooms)[0].name);
    }
    else{
        for(let room in Game.flags['Control'].memory.rooms){
            roomLogic.run(room);
            //utils.visualizeTerrainArray(room, Game.flags[room].memory.map);
            //utils.display2DArray(Game.flags[room].memory.map);
            //let mapData = utils.fastRoomPath('W7N3', 'W6N4');
            //let newMap = utils.generateMap(mapData[0]);
            //let newMap = utils.generateMap([['W7N3']]);
            //const tempCPU = Game.cpu.getUsed();
        }

        for(let room in Game.rooms){
            if(Game.flags['Control'].memory.maps[room] == undefined){
                utils.getRoomTerrain(room);
                Game.flags['Control'].memory.maps[room].sources = utils.getRoomSources(room);
                utils.calSourcesForRoom(Game.spawns['Spawn1'].pos, room);
            }
        }
    }
}