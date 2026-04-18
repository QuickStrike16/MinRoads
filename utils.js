module.exports.getRoomTerrain = function(roomName){
    const terrain = new Room.Terrain(roomName);
    const terrainArray = [];
    const roomEdge = [0,49];
    for (let x = 0; x < 50; x++) {
        const row = [];
        for (let y = 0; y < 50; y++) {
            const terrainType = terrain.get(x, y);
            if (terrainType === TERRAIN_MASK_WALL) {
                if(onEdge(x, y) == true){
                    row.push(1);
                }
                else{
                    row.push(2);
                }
            } else if(terrainType === TERRAIN_MASK_SWAMP){
                row.push(5);
            } else {
                if(onEdge(x, y) == true){
                    row.push(3);
                }
                else{
                    row.push(4);
                }
            }
        }
        terrainArray.push(row);
    }

    if(Game.rooms[roomName] == undefined) return terrainArray;

    const mineral = Game.rooms[roomName].find(FIND_MINERALS)[0];
    if(mineral != undefined){
        terrainArray[mineral.pos.x][mineral.pos.y] = 1;
    }
    const controllerIn = Game.rooms[roomName].controller;
    if(controllerIn != undefined){
        terrainArray[controllerIn.pos.x][controllerIn.pos.y] = 1;
    }
    for(let source of Game.rooms[roomName].find(FIND_SOURCES)){
        terrainArray[source.pos.x][source.pos.y] = 1;
    }
    setRoomMap(roomName, terrainArray);

    function onEdge(x, y){
        if(x == 0){
            return true;
        }
        if(x == 49){
            return true;
        }
        if(y == 0){
            return true;
        }
        if(y == 49){
            return true;
        }
    }
}



module.exports.getRoomMap = function(roomName){
    return getRoomMap(roomName);
}



function getRoomMap(roomName){
    let mapKey = [];
    let newMap = new Array(50).fill(null);

    for(let object in Game.flags['Control'].memory.maps[roomName]){
        if(Game.flags['Control'].memory.maps[roomName][object] == null){
            mapKey =  object.split('-');
        }
    }

    for(let row in newMap){
        newMap[row] = mapKey.splice(0, 50);
    }
    return newMap;
}



module.exports.setRoomMap = function(roomName, roomMap){
    setRoomMap(roomName, roomMap);
}



function setRoomMap(roomName, roomMap){
    let newKey = '';

    for(let row in roomMap){
        for(let element in roomMap[row]){
            if(row == 0 && element == 0){
                newKey = newKey.concat(roomMap[row][element]);
            }
            else{
                newKey = newKey.concat('-', roomMap[row][element]);
            }
        }
    }

    if(Game.flags['Control'].memory.maps[roomName] == undefined){
        Game.flags['Control'].memory.maps[roomName] = {};
    }
    else{
        for(let object in Game.flags['Control'].memory.maps[roomName]){
            if(Game.flags['Control'].memory.maps[roomName][object] == null){
                delete Game.flags['Control'].memory.maps[roomName][object];
            }
        }
    }

    Game.flags['Control'].memory.maps[roomName][newKey] = null;
}



module.exports.getRoomSources = function(roomName){
    let sourcesIn = Game.rooms[roomName].find(FIND_SOURCES);
    let roomSources = {};
    let tempMap = getRoomMap(roomName);

    if(sourcesIn.length > 1){
        if(sourcesIn[0].pos.getRangeTo(sourcesIn[1]) < 3){
            console.log('sources within 2 spaces');
            return;
        }
    }

    for(let source of sourcesIn){
        let posPos = creatPosArround(source.pos);
    
        for(let x = 0; x < posPos.length; x++){
            if(tempMap[posPos[x][0]][posPos[x][1]] < 3){
                posPos.splice(x, 1);
                x = x - 1;
            }
        }

        posPos.unshift([source.pos.x, source.pos.y]);

        roomSources[source.id] = {
            spaces: posPos
        }
    }

    return roomSources;

    function creatPosArround(startPos){

        let posArround = [];
        let checkPos = [1,3,5,7,2,4,6,8];

        for(let dir of checkPos){
            let newCords = getOfset([startPos.x, startPos.y], dir);
            posArround.push([newCords[0], newCords[1]]);
        }

        return posArround;

        function getOfset(cords, dir) {
            const offsets = {
                1: [0, -1],  // TOP
                2: [1, -1],  // TOP_RIGHT
                3: [1, 0],   // RIGHT
                4: [1, 1],   // BOTTOM_RIGHT
                5: [0, 1],   // BOTTOM
                6: [-1, 1],  // BOTTOM_LEFT
                7: [-1, 0],  // LEFT
                8: [-1, -1]  // TOP_LEFT
            };

            const offset = offsets[dir];

            return [cords[0] + offset[0], cords[1] + offset[1]];
        }
    }
}



module.exports.calSourcesForRoom = function(goalPos, roomN){

    if(Game.flags['Control'].memory.maps[roomN] == undefined){
        return false;
    }

    for(let source in Game.flags['Control'].memory.maps[roomN].sources){
        let startPos = Game.flags['Control'].memory.maps[roomN].sources[source].spaces[0];
        let tempMap = generateHeatMap(new RoomPosition(startPos[0], startPos[1], roomN), goalPos, 0);

        let sourcePath = getSinglePath(tempMap[0], tempMap[2]).length - 1;

        if(Game.flags['Control'].memory.maps[roomN].sources[source].paths == undefined){
            Game.flags['Control'].memory.maps[roomN].sources[source].paths = {};
        }

        Game.flags['Control'].memory.maps[roomN].sources[source].paths[goalPos.roomName] = sourcePath;
    }
}



module.exports.generateHeatMap = function(startPos, endPos, delay) {
    return generateHeatMap(startPos, endPos, delay);
}



module.exports.reUseHeatMap = function(startCords, posDest, heatMap, emptyMap, centerDelay) {
    return reUseHeatMap(startCords, posDest, heatMap, emptyMap, centerDelay);
}



function reUseHeatMap(startCords, posDest, map, emptyMap, centerDelay) {
    let activePos = [];
    let pathDistance = 0;
    let centerPos = false;
    const checkPos = [1,3,5,7,2,4,6,8];
    map = JSON.parse(JSON.stringify(map));

    for(let dest of posDest){
        map[dest[0]][dest[1]] = '0';
    }

    activePos.push([startCords[0], startCords[1], 0]) // x, y, delay
    activePos.push(null);
    map[startCords[0]][startCords[1]] = 100;

    while(pathDistance < 10000){
        let currentCheck = activePos.shift();

        if(currentCheck == null){
            currentCheck = activePos.shift();

            if(currentCheck == undefined){
                if(centerPos == false){
                    console.log('did not find goal in path 1');
                    return null;
                }
                else{
                    return [map, [centerPos[0], centerPos[1]]];
                }
            }

            pathDistance = pathDistance + 1;
            activePos.push(null);
        }

        if(currentCheck[2] < 1){

            for(const dir of checkPos){
                const newCords = getOfset([currentCheck[0], currentCheck[1]], dir);

                if(map[newCords[0]] != undefined){
                    const tempValue = parseInt(map[newCords[0]][newCords[1]]);

                    if(tempValue < 0){
                        const delayValue = getDelay(emptyMap[newCords[0]][newCords[1]]);
                        activePos.push([newCords[0], newCords[1], delayValue]);
                        map[newCords[0]][newCords[1]] = pathDistance + 101 + delayValue;
                    }
                    else if(tempValue == 0){
                        if(emptyMap[newCords[0]][newCords[1]] == '13'){
                            if(centerDelay == 0){
                                return [map, [newCords[0], newCords[1]]];
                            }
                            else{
                                centerDelay = centerDelay - 1;
                                centerPos = [newCords[0], newCords[1]];
                            }
                        }
                        else{
                            return [map, [newCords[0], newCords[1]]];
                        }
                    }
                }
            }
        }
        else{
            currentCheck[2] = currentCheck[2] - 1;
            activePos.push(currentCheck);
        }
    }

    console.log('did not find goal in path 2');
    return [map];

    function getDelay(type){
        switch(type){
            case '3':
                return 0;
            case '4':
                return 0;
            case '5':
                return 5;
            case '6':
                return 0;
            case '7':
                return 0;
            case '8':
                return 0;
            case '13':
                return 30;
            case '23':
                return 30;
            case '29':
                return 0;
            case '30':
                return 5;
            case '31':
                return 0;
            case '32':
                return 0;
            case '33':
                return 0;
            case '38':
                return 30;
            case '48':
                return 30;
            default:
                return null;
        }
    }

    function getOfset(cords, dir) {
        const offsets = {
            1: [0, -1],  // TOP
            2: [1, -1],  // TOP_RIGHT
            3: [1, 0],   // RIGHT
            4: [1, 1],   // BOTTOM_RIGHT
            5: [0, 1],   // BOTTOM
            6: [-1, 1],  // BOTTOM_LEFT
            7: [-1, 0],  // LEFT
            8: [-1, -1]  // TOP_LEFT
        };

        const offset = offsets[dir];

        return [cords[0] + offset[0], cords[1] + offset[1]];
    }
}



function saveMap(roomMap){
    let newKey = '';

    for(let row in roomMap){
        for(let element in roomMap[row]){
            if(row == 0 && element == 0){
                newKey = newKey.concat(roomMap[row][element]);
            }
            else{
                newKey = newKey.concat('+', roomMap[row][element]);
            }
        }
    }

    return [newKey, Math.floor(roomMap.length / 49), Math.floor(roomMap[0].length / 49)];
}



function getMap(roomMap){
    let mapKey = [];
    let newMap = new Array((roomMap[1] * 49) + 1).fill(null);

    mapKey = roomMap[0].split('+');

    for(let row in newMap){
        newMap[row] = mapKey.splice(0, ((roomMap[2] * 49) + 1));
    }
    return newMap;
}



function drawCircleAtPos(x, y, roomName) {
    // Instantiate the visual object for the specific room
    const visual = new RoomVisual(roomName);

    visual.circle(x, y, {
        fill: 'transparent',   // Interior color
        radius: 0.35,          // Size (0.5 fills the tile)
        stroke: '#ffffff',     // Outline color (white)
        strokeWidth: 0.05,     // Thickness of the line
        opacity: 0.5           // Transparency
    });
}

function calSourcePath(pathsData, sectionMap, goalPosition, roomEnergy, maxEnergy, emptyMap){
    let counting = 0;
    let maxDistance = firstDistance();
    const reCheckRate = 1;
    const reFreshRate = 1;
    const backTrackValue = 0.6;
    const checkBeyondAmount = 50;

    while(maxDistance > 1){
        for(let path in pathsData){
            if(pathsData[path].distance == maxDistance){

                if(pathsData[path].working.length == 0){
                    if(pathsData[path].path.length == 0){
                        pathsData[path].position = startPath(path);
                        pathsData[path].distance = getSinglePath(sectionMap, pathsData[path].position).length;
                        pathsData[path].working.push(path);
                        pathsData[path].spaces = sectionMap[pathsData[path].position[0]][pathsData[path].position[1]];
                        sectionMap[pathsData[path].position[0]][pathsData[path].position[1]] = 2;


                        //drawCircleAtPos(pathsData[path].position[0], pathsData[path].position[1], Game.spawns['Spawn1'].pos.roomName);
                    }
                }
                else{
                    if(takeStep(path, true) == false){
                        //return false;
                    }
                }

            }
        }

        for(let path in pathsData){
            if(pathsData[path].position !== true){
                let closeTo = [];

                for(let path2 in pathsData){
                    if(path != path2){
                        if(getDistance(pathsData[path].position, pathsData[path2].position) < 2){
                            closeTo.push(path2);
                        }
                    }
                }

                if(closeTo.length > 1){
                    sectionMap[pathsData[path].position[0]][pathsData[path].position[1]] = 2;
                    for(let close of closeTo){
                        if(pathsData[close].energy + pathsData[path].energy > maxEnergy){
                            console.log('to much energy in path 1');
                            return false;
                        }
                        else{
                            if(pathsData[close].distance > pathsData[path].distance){
                                for(let working of pathsData[close].working){
                                    pathsData[path].working.push(working);
                                }

                                for(let working of pathsData[close].working){
                                    pathsData[working].path.push(getDirection(pathsData[close].position, pathsData[path].position));
                                }

                                pathsData[close].distance = 0;
                                pathsData[close].position = true;
                                pathsData[close].closest = null;
                                pathsData[path].energy = pathsData[path].energy + pathsData[close].energy;
                                pathsData[path].closest = findClosestSource(pathsData[path].position, path, checkBeyondAmount + 5);

                                if(pathsData[path].closest.length != undefined){
                                    sectionMap[goalPosition[0]][goalPosition[1]] = -1;
                                    pathsData[path].closestMap = reUseHeatMap(pathsData[pathsData[path].closest].position, [pathsData[path].position], sectionMap, emptyMap, checkBeyondAmount)[0];
                                    sectionMap[goalPosition[0]][goalPosition[1]] = 0;
                                }
                            }
                            else{
                                console.log('somehow they are the same distance should not happen');
                                return false;
                            }
                        }
                    }
                }
                else if(maxDistance % reFreshRate == 0){
                    if(pathsData[path].closest != null){
                        if(pathsData[path].closest.length > 10){
                            const tempClosest = findClosestSource(pathsData[path].position, path, checkBeyondAmount + 5);
                            
                            if(tempClosest.length > 10){
                                if(tempClosest != pathsData[path].closest){
                                    pathsData[path].closest = tempClosest;
                                    sectionMap[goalPosition[0]][goalPosition[1]] = -1;
                                    pathsData[path].closestMap = reUseHeatMap(pathsData[pathsData[path].closest].position, [pathsData[path].position], sectionMap, emptyMap, checkBeyondAmount)[0];
                                    sectionMap[goalPosition[0]][goalPosition[1]] = 0;
                                }
                            }
                        }
                    }
                }
            }
        }

        maxDistance = maxDistance - 1;

        if(counting > 1000){
            maxDistance = 0;
            console.log('did not find path');
        }

        counting = counting + 1;

        if(Game.cpu.getUsed() > 450){
            Game.flags['Control'].memory.rooms[goalPosition[2]].mapData = JSON.parse(JSON.stringify(pathsData));
            let tempMap = saveMap(JSON.parse(JSON.stringify(sectionMap)));
            Game.flags['Control'].memory.rooms[goalPosition[2]].generationMap = {};
            Game.flags['Control'].memory.rooms[goalPosition[2]].generationMap[tempMap[0]] = [tempMap[1], tempMap[2], [goalPosition[0], goalPosition[1]]];
            return false;
        }
    }

    let allDone = true;
    for(let path in pathsData){
        if(pathsData[path].position !== true){
            if(getDistance(pathsData[path].position, goalPosition) === 1){
                const tempDir = getDirection(pathsData[path].position, goalPosition);

                for(let working of pathsData[path].working){
                    pathsData[working].path.push(tempDir);
                }
            }
            else{
                allDone = false;
            }
        }
    }

    if(Game.time % 20 < 10){
        visualizeTerrainArray('W3N10', sectionMap, [25,25]);
        //visualizeTerrainArray('W8N4', pathsData['1f8907717df7113'].closestMap, [25,25]);
    }
    else{
        visualizeTerrainArray('W3N10', sectionMap, [25,25]);
        //visualizeTerrainArray(Game.spawns['Spawn1'].pos.roomName, pathsData['1f8907717df7113'].closestMap, [25,25]);
    }

    if(allDone == true){
        return pathsData;
    }
    else{
        console.log('did not find a path 1');
        return false;
    }

    function firstDistance(){
        let firstValue = 0;

        for(let x = 0; x < Object.keys(pathsData).length; x++){
            firstValue = pathsData[Object.keys(pathsData)[x]].distance;

            if(firstValue != 0){
                return firstValue;
            }
        }

        console.log('this should not happen there should be path');
        return 0;
    }

    function takeStep(source, first){

        if(pathsData[source].closest.length > 10){
            const curDiff = getDistance(pathsData[source].position, pathsData[pathsData[source].closest].position);

            if(curDiff == 0){
                for(let working of pathsData[pathsData[source].closest].working){
                    pathsData[source].working.push(working);
                }
                pathsData[pathsData[source].closest].distance = 0;
                pathsData[pathsData[source].closest].position = true;
                pathsData[pathsData[source].closest].closest = null;
                pathsData[source].closest = findClosestSource(pathsData[source].position, source, checkBeyondAmount + 5);

                if(pathsData[source].closest.length != undefined){
                    sectionMap[goalPosition[0]][goalPosition[1]] = -1;
                    pathsData[source].closestMap = reUseHeatMap(pathsData[pathsData[source].closest].position, [pathsData[source].position], sectionMap, emptyMap, checkBeyondAmount)[0];
                    sectionMap[goalPosition[0]][goalPosition[1]] = 0;
                    console.log('making a second closest map');
                    return false;
                }
            }
            else if(curDiff < 2){
                twoPathsClose(source);
                return false;
            }
        }
        
        if(pathsData[source].closest.length < 10){
            console.log('back track failed 1');
            return;
        }
        else if(pathsData[source].closest.length == undefined){
            if(pathsData[source].closest == true){
                onlyOnePath(source, true);
            }
            else if(pathsData[source].closest == false){
                if(maxDistance % reCheckRate == 0){
                    pathsData[source].closest = findClosestSource(pathsData[source].position, source, checkBeyondAmount + 5);

                    if(pathsData[source].closest.length != undefined){
                        sectionMap[goalPosition[0]][goalPosition[1]] = -1;
                        pathsData[source].closestMap = reUseHeatMap(pathsData[pathsData[source].closest].position, [pathsData[source].position], sectionMap, emptyMap, checkBeyondAmount)[0];
                        sectionMap[goalPosition[0]][goalPosition[1]] = 0;

                        takeStep(source, true);
                    }
                    else{
                        onlyOnePath(source, true);
                    }
                }
                else{
                    onlyOnePath(source, true);
                }
            }
            else{
                onlyOnePath(source, true);
                pathsData[source].closest = pathsData[source].closest - 1;

                if(pathsData[source].closest == 0){
                    console.log('update map');
                }
            }
        }
        else{
            const cords = createCords(pathsData[source].position);
            const negValues = mapValueArroundNeg(sectionMap, pathsData[source].spaces, cords);
            const posValues = mapValueArroundPos(pathsData[source].closestMap, pathsData[source].position, cords);
            let best = false;

            if(negValues[0] === true){
                console.log('reached end');
                return false
            }
            
            if(posValues[0] === true){
                best = [posValues[1][0],2];
            }

            if(best == false){
                best = bestDir([negValues, posValues]);
            }

            if(pathsData[source].closestMap[cords[best[0]][1]][cords[best[0]][2]] < 103){
                if(pathsData[pathsData[source].closest].working.length == 0){
                    const closeStart = pathsData[pathsData[source].closest].position;
                    pathsData[pathsData[source].closest].position = startPath(pathsData[source].closest);
                    pathsData[pathsData[source].closest].distance = getSinglePath(sectionMap, pathsData[pathsData[source].closest].position).length;
                    pathsData[pathsData[source].closest].working.push(pathsData[source].closest);
                    pathsData[pathsData[source].closest].spaces = sectionMap[pathsData[pathsData[source].closest].position[0]][pathsData[pathsData[source].closest].position[1]];
                    sectionMap[pathsData[pathsData[source].closest].position[0]][pathsData[pathsData[source].closest].position[1]] = 2;

                    //drawCircleAtPos(pathsData[pathsData[source].closest].position[0], pathsData[pathsData[source].closest].position[1], Game.spawns['Spawn1'].pos.roomName);
                    
                    const closeSit = pathsData[pathsData[source].closest].position;
                    const closeCords = createCords(closeStart);
                    onlyOnePath(pathsData[source].closest, false);

                    let closeValid = [];
                    let closeChosen = [closeSit];
                    let counting = 0;
                    let minerSpaces = 1;

                    for(let close of closeCords){
                        if(sectionMap[close[1]][close[2]] != '2'){
                            closeValid.push([close[1], close[2]]);//getDistance(
                        }
                    }

                    if(roomEnergy < 550){
                        if(roomEnergy < 350){
                            if(pathsData[pathsData[source].closest].energy == 10){
                                minerSpaces = 3;
                            }
                            else{
                                minerSpaces = 2;
                            }
                        }
                        else{
                            if(pathsData[pathsData[source].closest].energy == 10){
                                minerSpaces = 2;
                            }
                        }
                    }

                    while(closeValid.length > 0){
                        let addThisTime = [];
                        for(let x = closeValid.length - 1; x > -1; x--){
                            for(let y = closeChosen.length - 1; y > -1; y--){
                                if(getDistance(closeChosen[y], closeValid[x]) == 1){
                                    addThisTime.push(x);
                                }
                            }
                        }

                        for(let add of addThisTime){
                            if(closeChosen.length < minerSpaces + 1){
                                closeChosen.push(closeValid[add]);
                                closeValid.splice(add, 1);
                            }
                            else{
                                closeValid = [];
                            }
                        }

                        counting = counting + 1;
                        if(counting > 10){
                            closeValid = [];
                        }
                    }

                    for(let close of closeChosen){
                        sectionMap[close[0]][close[1]] = 2;
                    }

                    pathsData[source].closestMap = reUseHeatMap(pathsData[pathsData[source].closest].position, [pathsData[source].position], sectionMap, emptyMap, checkBeyondAmount + 25)[0];

                    if(getSinglePath(sectionMap, pathsData[source].position) == false){
                        pathsData[source].closestMap = reUseHeatMap(pathsData[pathsData[source].closest].position, [pathsData[source].position], sectionMap, emptyMap, checkBeyondAmount + 100)[0];
                        let counting = 0;

                        while(counting < 20){
                            moveBackOneStep(source);
                            const newValue = getSinglePath(sectionMap, pathsData[source].position);

                            if(newValue != false){
                                counting = 20;
                                pathsData[source].distance = newValue.length;
                            }

                            counting = counting + 1;
                        }
                        return false;
                    }
                    else{
                        takeStep(source, false);
                        return false;
                    }
                }
            }

            if(best[1] == 2){
                for(let working of pathsData[source].working){
                    pathsData[working].path.push(cords[best[0]][0]);
                }
                pathsData[source].distance = pathsData[source].distance - 1;
                pathsData[source].position = [cords[best[0]][1], cords[best[0]][2]];
                pathsData[source].spaces = sectionMap[pathsData[source].position[0]][pathsData[source].position[1]];
                sectionMap[pathsData[source].position[0]][pathsData[source].position[1]] = 2;

                //drawCircleAtPos(pathsData[source].position[0], pathsData[source].position[1], Game.spawns['Spawn1'].pos.roomName);
            }
            else{
                if(first == true){
                    const bigDiff = getDistance(pathsData[source].position, pathsData[pathsData[source].closest].position);
                    if(bigDiff < 2){
                        twoPathsClose(source);
                    }
                    else{
                        pathsData[source].closest = findClosestSource(pathsData[source].position, source, checkBeyondAmount + 10);

                        if(pathsData[source].closest.length != undefined){
                            sectionMap[goalPosition[0]][goalPosition[1]] = -1;
                            pathsData[source].closestMap = reUseHeatMap(pathsData[pathsData[source].closest].position, [pathsData[source].position], sectionMap, emptyMap, checkBeyondAmount)[0];
                            sectionMap[goalPosition[0]][goalPosition[1]] = 0;
                        }

                        takeStep(source, false);
                    }
                }
                else{
                    const normalMerg = getNormalMerge(source);//value of merge position
                    const thisBack = calBackTrack(source, pathsData[source].closest, normalMerg[1]);//value of merge position, backValue currently, backTrackSteps
                    const closestBack = calBackTrack(pathsData[source].closest, source, []);

                    const thisGain = thisBack[1] - ((thisBack[0] - normalMerg[0]) * backTrackValue);
                    const closeGain = closestBack[1] - ((closestBack[0] - normalMerg[0]) * backTrackValue);
                    
                    if(thisGain < 0 || closeGain < 0){
                        if(thisGain <= closeGain){
                            if(thisBack[2] == 0){
                                const tempDir = getDirection(pathsData[source].position, pathsData[pathsData[source].closest].position);
                                for(let working of pathsData[source].working){
                                    pathsData[working].path.push(tempDir);
                                }
                                pathsData[source].position = moveOneSpace(pathsData[source].position[0], pathsData[source].position[1], tempDir);
                                pathsData[source].spaces = sectionMap[pathsData[source].position[0]][pathsData[source].position[1]];
                                sectionMap[pathsData[source].position[0]][pathsData[source].position[1]] = 2;
                            }
                            else{
                                for(let x = 0; x < thisBack[2]; x++){
                                    moveBackOnePlace(source);
                                }
                            }

                            pathsData[source].distance = getSinglePath(sectionMap, pathsData[source].position).length;
                            maxDistance = pathsData[source].distance + 1;
                            return false;
                        }
                        else{
                            if(pathsData[pathsData[source].closest].distance > maxDistance + 1){
                                for(let x = 0; x < closestBack[2]; x++){
                                    moveBackOnePlace(pathsData[source].closest);
                                }

                                pathsData[pathsData[source].closest].distance = getSinglePath(sectionMap, pathsData[pathsData[source].closest].position).length;
                                maxDistance = pathsData[pathsData[source].closest].distance + 1;
                            }
                            //dont think I need to do anything here
                            return false;
                        }
                    }
                    else{
                        for(let working of pathsData[source].working){
                            pathsData[working].path.push(cords[best[0]][0]);
                        }
                        pathsData[source].distance = pathsData[source].distance - 1;
                        pathsData[source].position = [cords[best[0]][1], cords[best[0]][2]];
                        pathsData[source].spaces = sectionMap[pathsData[source].position[0]][pathsData[source].position[1]];
                        sectionMap[pathsData[source].position[0]][pathsData[source].position[1]] = 2;
                        pathsData[source].closest = reCheckRate - 1;

                        //drawCircleAtPos(pathsData[source].position[0], pathsData[source].position[1], Game.spawns['Spawn1'].pos.roomName);
                    }
                }
            }
        }
    }

    function moveOneSpace(x, y, direction) {
        // Define the offsets for each direction
        const offsets = {
            1: { dx: 0, dy: -1 }, // TOP
            2: { dx: 1, dy: -1 }, // TOP_RIGHT
            3: { dx: 1, dy: 0 },  // RIGHT
            4: { dx: 1, dy: 1 },  // BOTTOM_RIGHT
            5: { dx: 0, dy: 1 },  // BOTTOM
            6: { dx: -1, dy: 1 }, // BOTTOM_LEFT
            7: { dx: -1, dy: 0 }, // LEFT
            8: { dx: -1, dy: -1 } // TOP_LEFT
        };

        // Get the offset for the given direction
        const offset = offsets[direction];

        // Calculate the new x and y
        const newX = x + offset.dx;
        const newY = y + offset.dy;

        return [newX, newY];
    }

    function moveBackOneStep(sourceHere){

        const cords = createCords(pathsData[sourceHere].position);
        const negValues = mapValueArroundNeg(sectionMap, pathsData[sourceHere].spaces, cords);
        const posValues = mapValueArroundPos(pathsData[sourceHere].closestMap, pathsData[sourceHere].position, cords);

        let best = bestDir([posValues, negValues]);

        if(best[0] === false){
            best = bestDir([negValues, posValues]);
        }

        for(let working of pathsData[sourceHere].working){
            pathsData[working].path.push(cords[best[0]][0]);
        }
        pathsData[sourceHere].position = [cords[best[0]][1], cords[best[0]][2]];
        pathsData[sourceHere].spaces = sectionMap[pathsData[sourceHere].position[0]][pathsData[sourceHere].position[1]];
        sectionMap[pathsData[sourceHere].position[0]][pathsData[sourceHere].position[1]] = 2;

        //drawCircleAtPos(pathsData[sourceHere].position[0], pathsData[sourceHere].position[1], Game.spawns['Spawn1'].pos.roomName);
    }

    function twoPathsClose(source){
        const curDiff = getDistance(pathsData[source].position, pathsData[pathsData[source].closest].position);
        const posPos = getCommonNeighbors(pathsData[source].position, pathsData[pathsData[source].closest].position);

        if(pathsData[source].distance != pathsData[pathsData[source].closest].distance){
            if(curDiff !== 1){
                console.log('this should not happen 2');
            }

            if(pathsData[pathsData[source].closest].path.length == 0){
                onlyOnePath(source, true);
                return false;
            }

            if(emptyMap[pathsData[pathsData[source].closest].position[0]][pathsData[pathsData[source].closest].position[1]] == '3'){
                onlyOnePath(source, true);
                return false;
            }

            for(let working of pathsData[source].working){
                pathsData[working].path.push(getDirection(pathsData[source].position, pathsData[pathsData[source].closest].position));
            }

            pathsData[source].position = pathsData[pathsData[source].closest].position;
            for(let working of pathsData[pathsData[source].closest].working){
                pathsData[source].working.push(working);
            }
            pathsData[pathsData[source].closest].distance = 0;
            pathsData[pathsData[source].closest].position = true;
            pathsData[pathsData[source].closest].closest = null;
            pathsData[source].distance = getSinglePath(sectionMap, pathsData[source].position).length;
            maxDistance = pathsData[source].distance + 1;
            pathsData[source].closest = findClosestSource(pathsData[source].position, source, checkBeyondAmount + 5);
            pathsData[source].spaces = sectionMap[pathsData[source].position[0]][pathsData[source].position[1]];
            sectionMap[pathsData[source].position[0]][pathsData[source].position[1]] = 2;

            if(pathsData[source].closest.length != undefined){
                sectionMap[goalPosition[0]][goalPosition[1]] = -1;
                pathsData[source].closestMap = reUseHeatMap(pathsData[pathsData[source].closest].position, [pathsData[source].position], sectionMap, emptyMap, checkBeyondAmount)[0];
                sectionMap[goalPosition[0]][goalPosition[1]] = 0;
                return false;
            }

            //drawCircleAtPos(pathsData[source].position[0], pathsData[source].position[1], Game.spawns['Spawn1'].pos.roomName);
        }
        else{
            if(posPos.length > 0){
                let bestPos = false;
                let bestValue = -10000;

                for(let pos of posPos){
                    const tempValue = parseInt(sectionMap[pos[0]][pos[1]]);
                    if(tempValue < 1){
                        if(tempValue > bestValue){
                            bestValue = tempValue;
                            bestPos = pos;
                        }
                    }
                }

                for(let working of pathsData[pathsData[source].closest].working){
                    pathsData[working].path.push(getDirection(pathsData[pathsData[source].closest].position, bestPos));
                }

                for(let working of pathsData[source].working){
                    pathsData[working].path.push(getDirection(pathsData[source].position, bestPos));
                }

                for(let working of pathsData[pathsData[source].closest].working){
                    pathsData[source].working.push(working);
                }
                pathsData[pathsData[source].closest].distance = 0;
                pathsData[pathsData[source].closest].position = true;
                pathsData[pathsData[source].closest].closest = null;
                pathsData[source].position = bestPos;
                pathsData[source].distance = getSinglePath(sectionMap, pathsData[source].position).length;
                maxDistance = pathsData[source].distance + 1;
                pathsData[source].closest = findClosestSource(pathsData[source].position, source, checkBeyondAmount + 5);
                pathsData[source].spaces = sectionMap[pathsData[source].position[0]][pathsData[source].position[1]];
                sectionMap[pathsData[source].position[0]][pathsData[source].position[1]] = 2;

                if(pathsData[source].closest.length != undefined){
                    sectionMap[goalPosition[0]][goalPosition[1]] = -1;
                    pathsData[source].closestMap = reUseHeatMap(pathsData[pathsData[source].closest].position, [pathsData[source].position], sectionMap, emptyMap, checkBeyondAmount)[0];
                    sectionMap[goalPosition[0]][goalPosition[1]] = 0;
                    return false;
                }

                //drawCircleAtPos(bestPos[0], bestPos[1], Game.spawns['Spawn1'].pos.roomName);
            }
            else{
                console.log('this should not happen and I hope it does not');
                return false;
            }
        }
    }

    function moveBackOnePlace(sourceHere){
        pathsData[sourceHere].closestMap = reUseHeatMap(pathsData[pathsData[sourceHere].closest].position, [pathsData[sourceHere].position], sectionMap, emptyMap, checkBeyondAmount)[0];

        const cords = createCords(pathsData[sourceHere].position);
        const negValues = mapValueArroundNeg(sectionMap, pathsData[sourceHere].spaces, cords);
        const posValues = mapValueArroundPos(pathsData[sourceHere].closestMap, pathsData[sourceHere].position, cords);
        const best = bestDir([posValues, negValues]);

        pathsData[sourceHere].position = [cords[best[0]][1], cords[best[0]][2]];
        pathsData[sourceHere].spaces = sectionMap[pathsData[sourceHere].position[0]][pathsData[sourceHere].position[1]];

        for(let working of pathsData[sourceHere].working){
            pathsData[working].path.push(cords[best[0]][0]);
        }
        sectionMap[pathsData[sourceHere].position[0]][pathsData[sourceHere].position[1]] = 2;

        //drawCircleAtPos(pathsData[sourceHere].position[0], pathsData[sourceHere].position[1], Game.spawns['Spawn1'].pos.roomName);
    }

    function calBackTrack(source, closeSource, closePath){

        let tempPathsData = JSON.parse(JSON.stringify(pathsData));
        let counting = 0;
        let backValue = 0;
        let updateOther = false;
        let backTrackSteps = 0;

        tempPathsData[source].closest = closeSource;
        tempPathsData[tempPathsData[source].closest].closest = source;

        while(counting < 100){
            const thisBackValue = moveBackOneStep(source, updateOther, true);

            if(thisBackValue < 0){
                if(updateOther == false){
                    updateOther = true;
                    backTrackSteps = counting;
                    tempPathsData[source].distance = getSinglePath(sectionMap, tempPathsData[source].position).length;
                }
            }
            else{
                if(updateOther == true){
                    updateOther = false;
                }
                backValue = backValue + thisBackValue;
            }

            if(closePath.length > 0){
                const bestValue = getClosest(tempPathsData[source].position);

                if(bestValue < 2){
                    if(bestValue == 1){
                        return [tempPathsData[source].distance - 1, backValue, backTrackSteps];
                    }
                    else{
                        return [tempPathsData[source].distance, backValue, backTrackSteps];
                    }
                }
            }

            if(getDistance(tempPathsData[source].position, tempPathsData[tempPathsData[source].closest].position) < 2){
                if(getDistance(tempPathsData[source].position, tempPathsData[tempPathsData[source].closest].position) == 1){
                    return [tempPathsData[source].distance - 1, backValue, backTrackSteps];
                }
                else{
                    return [tempPathsData[source].distance, backValue, backTrackSteps];
                }
            }

            if(emptyMap[tempPathsData[source].position[0]][tempPathsData[source].position[1]] == 13){
                return [tempPathsData[source].distance, backValue, backTrackSteps];
            }

            counting = counting + 1;
        }

        console.log('back track failed 2');
        return false

        function getClosest(curPos){
            let bestValue = 1000;

            for(let close of closePath){
                const tempDist = getDistance(curPos, close);
                
                if(tempDist < bestValue){
                    bestValue = tempDist;
                }
            }

            return bestValue;
        }

        function moveBackOneStep(sourceHere, updateOther, first){

            const cords = createCords(tempPathsData[sourceHere].position);
            const negValues = mapValueArroundNeg(sectionMap, tempPathsData[sourceHere].spaces, cords);
            const posValues = mapValueArroundPos(tempPathsData[sourceHere].closestMap, tempPathsData[sourceHere].position, cords);

            if(negValues[0] === true){
                tempPathsData[sourceHere].position = [negValues[1][1], negValues[1][2]];
                tempPathsData[sourceHere].distance = tempPathsData[sourceHere].distance - 1;
                return - backTrackValue;
            }

            let best = bestDir([posValues, negValues]);

            if(best[0] === false){
                best = bestDir([negValues, posValues]);
            }
            else if(best[1] === 1){
                if(first == true){
                    if(updateOther == true){
                        tempPathsData[sourceHere].closestMap = reUseHeatMap(tempPathsData[tempPathsData[sourceHere].closest].position, [tempPathsData[sourceHere].position], sectionMap, emptyMap, checkBeyondAmount)[0];
                        return moveBackOneStep(sourceHere, updateOther, false);
                    }
                }
            }

            tempPathsData[sourceHere].position = [cords[best[0]][1], cords[best[0]][2]];
            tempPathsData[sourceHere].spaces = sectionMap[tempPathsData[sourceHere].position[0]][tempPathsData[sourceHere].position[1]];

            if(best[1] == 2){
                tempPathsData[sourceHere].distance = tempPathsData[sourceHere].distance - 1;
                return - backTrackValue;
            }
            else{

                if(negValues[1].includes(best[0]) == true){
                    return 1;
                }
                else{
                    tempPathsData[sourceHere].distance = tempPathsData[sourceHere].distance + 1;
                    return 2;
                }
            }
        }
    }

    function getNormalMerge(source){

        let tempPathsData = JSON.parse(JSON.stringify(pathsData));
        let counting = tempPathsData[source].distance + 1;
        let pathPos = [];

        tempPathsData[tempPathsData[source].closest].closest = source;

        while(counting > 0){

            if(tempPathsData[source].distance == counting){
                if(moveOneStep(source, true) == true){
                    pathPos.push(tempPathsData[tempPathsData[source].closest].position);
                    return [counting - 1, pathPos];
                }
            }

            if(tempPathsData[tempPathsData[source].closest].distance == counting){
                if(moveOneStep(tempPathsData[source].closest, true) == true){
                    pathPos.push(tempPathsData[tempPathsData[source].closest].position);
                    return [counting - 1, pathPos];
                }
            }

            pathPos.push(tempPathsData[tempPathsData[source].closest].position);

            const curDist = getDistance(tempPathsData[source].position, tempPathsData[tempPathsData[source].closest].position);
            if(curDist < 2){
                if(curDist == 0){
                    return [counting - 1, pathPos];
                }
                return [counting - 2, pathPos];
            }

            counting = counting - 1;
        }

        return [0, pathPos];

        function moveOneStep(sourceHere, first){

            const cords = createCords(tempPathsData[sourceHere].position);
            const negValues = mapValueArroundNeg(sectionMap, tempPathsData[sourceHere].spaces, cords);
            const posValues = mapValueArroundPos(tempPathsData[sourceHere].closestMap, tempPathsData[sourceHere].position, cords);

            if(posValues[0] === true){
                return true;
            }

            if(negValues[0] === true){
                return true;
            }

            let best = bestDir([negValues, posValues]);
            
            if(first == true){
                if(best[1] === 1){
                    if(counting % reCheckRate == 0){
                        tempPathsData[sourceHere].closestMap = reUseHeatMap(tempPathsData[tempPathsData[sourceHere].closest].position, [tempPathsData[sourceHere].position], sectionMap, emptyMap, checkBeyondAmount + 5)[0];
                        return moveOneStep(sourceHere, false);
                    }
                }
            }

            tempPathsData[sourceHere].distance = tempPathsData[sourceHere].distance - 1;
            tempPathsData[sourceHere].position = [cords[best[0]][1], cords[best[0]][2]];
        }
    }

    function getDistance(cords1, cords2){
        const xDiff = Math.abs(cords1[0] - cords2[0]);
        const yDiff = Math.abs(cords1[1] - cords2[1]);
        return Math.max(xDiff, yDiff);
    }

    function onlyOnePath(source, updateMap){
        const lowestDir = bestValueArround(sectionMap, pathsData[source].position);

        for(let working of pathsData[source].working){
            pathsData[working].path.push(lowestDir[1]);
        }
        pathsData[source].distance = pathsData[source].distance - 1;
        pathsData[source].position = [lowestDir[0][0], lowestDir[0][1]];
        pathsData[source].spaces = sectionMap[pathsData[source].position[0]][pathsData[source].position[1]];
        if(updateMap == true){
            sectionMap[pathsData[source].position[0]][pathsData[source].position[1]] = 2;
        }

        //drawCircleAtPos(pathsData[source].position[0], pathsData[source].position[1], Game.spawns['Spawn1'].pos.roomName);
    }

    function createCords(pos){
        return createdCords = [
            [1, pos[0], pos[1] - 1],
            [3, pos[0] + 1, pos[1]],
            [5, pos[0], pos[1] + 1],
            [7, pos[0] - 1, pos[1]],
            [2, pos[0] + 1, pos[1] - 1],
            [4, pos[0] + 1, pos[1] + 1],
            [6, pos[0] - 1, pos[1] + 1],
            [8, pos[0] - 1, pos[1] - 1]
        ];
    }

    function getDirection(pos1, pos2) {
        const dx = pos2[0] - pos1[0];
        const dy = pos2[1] - pos1[1];

        // Normalize dx/dy to -1, 0, or 1
        const normalizedX = dx === 0 ? 0 : (dx > 0 ? 1 : -1);
        const normalizedY = dy === 0 ? 0 : (dy > 0 ? 1 : -1);

        // Map the normalized direction to Screeps constants
        if (normalizedX === 0  && normalizedY === -1) return TOP;          // 1
        if (normalizedX === 1  && normalizedY === -1) return TOP_RIGHT;    // 2
        if (normalizedX === 1  && normalizedY === 0)  return RIGHT;        // 3
        if (normalizedX === 1  && normalizedY === 1)  return BOTTOM_RIGHT; // 4
        if (normalizedX === 0  && normalizedY === 1)  return BOTTOM;       // 5
        if (normalizedX === -1 && normalizedY === 1)  return BOTTOM_LEFT;  // 6
        if (normalizedX === -1 && normalizedY === 0)  return LEFT;         // 7
        if (normalizedX === -1 && normalizedY === -1) return TOP_LEFT;     // 8

        return 0;
    }

    function getCommonNeighbors(coord1, coord2) {
        const [x1, y1] = coord1;
        const [x2, y2] = coord2;
        const common = [];

        // Check the 3x3 area around the first coordinate
        for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
                const tx = x1 + dx;
                const ty = y1 + dy;

                // Skip the first coordinate itself
                if (tx === x1 && ty === y1) continue;

                // Check if this spot is also 1 step from the second coordinate
                // (But is not the second coordinate itself)
                const distTo2 = Math.max(Math.abs(tx - x2), Math.abs(ty - y2));
                if (distTo2 === 1) {
                    common.push([tx, ty]);
                }
            }
        }
        return common;
    }

    function bestDir(pathValues){
        let bestDir = {};

        for(let dir of pathValues[0][0]){
            bestDir[dir] = 0
        }

        for(let path in pathValues){
            for(let dir of pathValues[path][0]){
                if(bestDir[dir] != undefined){
                    bestDir[dir] = bestDir[dir] + 1;
                }
            }
        }

        let dir = false;
        let mostDir = 0;

        for(let testDir in bestDir){
            if(bestDir[testDir] > mostDir){
                dir = testDir;
                mostDir = bestDir[testDir];
            }
        }

        return [dir, bestDir[dir]];
    }

    function mapValueArroundPos(heatMap, pos, cords){
        let checkValue = [];
        let arroundValues = [[],[],[]];//better, same, worse
        let bestValue = 10000;
        let changed = false;
        let currentValue = null 

        if(heatMap[pos[0]] != undefined){
            currentValue = parseInt(heatMap[pos[0]][pos[1]]);

            if(currentValue == 2){
                console.log('figure out a way on not having 2 here');
            }
        }

        for(let dir of cords){
            if(heatMap[dir[1]] != undefined){
                let tempValue = parseInt(heatMap[dir[1]][dir[2]]);
                if(tempValue > 99){
                    checkValue.push([dir, tempValue]);

                    if(tempValue < bestValue){
                        bestValue = tempValue;
                        changed = true;
                    }
                }
                else{
                    checkValue.push([dir, 10000]);
                }
            }
            else{
                checkValue.push([dir, 10000]);
            }
        }

        if(changed == false){
            bestValue = -1;
        }

        for(let dir in cords){
            if(checkValue[dir][1] == bestValue){
                if(bestValue == 100){
                    if(emptyMap[cords[dir][1]][cords[dir][2]] !== '1'){
                        return [true, dir];
                    }
                }
                arroundValues[0].push(dir);
            }
            else if(checkValue[dir][1] == currentValue){
                arroundValues[1].push(dir);
            }
            else{
                arroundValues[2].push(dir);
            }
        }

        return arroundValues;
    }

    function mapValueArroundNeg(heatMap, currentValue, cords){
        let checkValue = [];
        let arroundValues = [[],[],[]];//better, same, worse
        let bestValue = -10000;
        let changed = false;

        for(let dir of cords){
            if(heatMap[dir[1]] != undefined){
                let tempValue = parseInt(heatMap[dir[1]][dir[2]]);
                if(tempValue < 1){
                    checkValue.push([dir, tempValue]);

                    if(tempValue > bestValue){
                        bestValue = tempValue;
                        changed = true;
                    }
                }
                else{
                    checkValue.push([dir, -10000]);
                }
            }
            else{
                checkValue.push([dir, -10000]);
            }
        }

        if(changed == false){
            bestValue = -1;
        }

        for(let dir in cords){
            if(checkValue[dir][1] == bestValue){
                if(bestValue == 0){
                    return [true, cords[dir]];
                }
                arroundValues[0].push(dir);
            }
            else if(checkValue[dir][1] > currentValue - 1){
                if(emptyMap[cords[dir][1]][cords[dir][2]] != '3'){
                    arroundValues[1].push(dir);
                }
            }
            else{
                arroundValues[2].push(dir);
            }
        }
        
        return arroundValues;

        function getOfset(cords, dir) {
            const offsets = {
                1: [0, -1],  // TOP
                2: [1, -1],  // TOP_RIGHT
                3: [1, 0],   // RIGHT
                4: [1, 1],   // BOTTOM_RIGHT
                5: [0, 1],   // BOTTOM
                6: [-1, 1],  // BOTTOM_LEFT
                7: [-1, 0],  // LEFT
                8: [-1, -1]  // TOP_LEFT
            };

            const offset = offsets[dir];

            return [cords[0] + offset[0], cords[1] + offset[1]];
        }
    }

    function startPath(source){
        if(pathsData[source].closest === null){

            pathsData[source].closest = findClosestSource(pathsData[source].position, source, checkBeyondAmount + 25);

            if(pathsData[source].closest.length != undefined){
                sectionMap[goalPosition[0]][goalPosition[1]] = -1;
                pathsData[source].closestMap = reUseHeatMap(pathsData[pathsData[source].closest].position, [pathsData[source].position], sectionMap, emptyMap, checkBeyondAmount)[0];
                sectionMap[goalPosition[0]][goalPosition[1]] = 0;
            }

            if(roomEnergy < 550){
                if(roomEnergy < 350){
                    return moreSpacesPath();
                }
                else{
                    if(pathsData[source].energy == 5){
                        return bestPath();
                    }
                    else{
                        return moreSpacesPath();
                    }
                }
            }
            else{
                return bestPath();
            }
        }
        else{
            console.log('another path close at source start');
            return false;
        }

        function moreSpacesPath(){
            let bestSpace = false;
            let bestValue = 10000;
            let lowestValue = -10000;

            for(let space of pathsData[source].spaces){

                if(space[3] == 1){
                    space[2] = space[2] - 3;
                }

                if(space[2] > lowestValue){
                    lowestValue = space[2];
                    if(pathsData[source].closestMap.length != 0){
                        bestValue = pathsData[source].closestMap[space[0]][space[1]];
                    }
                    bestSpace = space;

                    if(bestValue < 100){
                        bestValue = 10000;
                    }
                }
                else if(space[2] == lowestValue){
                    let tempValue = 1000;
                    if(pathsData[source].closestMap.length != 0){
                        tempValue = pathsData[source].closestMap[space[0]][space[1]];
                    }

                    if(tempValue > 99){
                        if(tempValue < bestValue){
                            bestValue = tempValue;
                            bestSpace = space;
                        }
                    }
                }
            }

            return [bestSpace[0], bestSpace[1]];
        }

        function bestPath(){
            let bestSpace = false;
            let bestValue = 10000;
            let lowestValue = false;

            for(let space of pathsData[source].spaces){
                if(lowestValue == false){
                    lowestValue = space[2];
                }

                if(space[2] == lowestValue){
                    let tempValue = pathsData[source].closestMap[space[0]][space[1]];

                    if(tempValue < 0){
                        tempValue = 5000;
                        const closeCords = createCords(space);

                        for(let close of closeCords){
                            if(sectionMap[close[1]][close[2]] == '2'){
                                tempValue = tempValue - 1;
                            }
                        }
                    }

                    if(tempValue < bestValue){
                        bestValue = tempValue;
                        bestSpace = space;
                    }
                }
            }

            return [bestSpace[0], bestSpace[1]];
        }
    }

    function findClosestSource(startCords, source, centerDelay){

        let cords = [];

        for(let path in pathsData){
            if(path != source){
                if(pathsData[path].position != true){
                    cords.push(pathsData[path].position);
                }
            }
        }

        if(cords.length == 0){
            return true;
        }

        const tempMap = reUseHeatMap(startCords, cords, sectionMap, emptyMap, centerDelay, checkBeyondAmount);

        for(let path in pathsData){
            if(pathsData[path].position[0] == tempMap[1][0]){
                if(pathsData[path].position[1] == tempMap[1][1]){
                    return path;
                }
            }
        }

        return false;
    }
}



module.exports.addSource = function(roomN, source, maxEnergy) {
    let roomData = Game.flags['Control'].memory.rooms[roomN];
    let sourceData = Game.flags['Control'].memory.maps[source[1]].sources[source[0]];
    let spaceData = JSON.parse(JSON.stringify(sourceData.spaces));
    let endPos = new RoomPosition(roomData.center[0], roomData.center[1], roomN);
    let startPos = new RoomPosition(sourceData.spaces[0][0], sourceData.spaces[0][1], source[1]);
    let avalibleFlags = [];

    if(roomData.paths != undefined){
        addsources();
    }
    else{
        firstSource();
    }

    function addsources(){
        if(roomData.generationMap == undefined){
            updatePaths(roomN, false);
            let roomDistance = getRoomDistance();

            if(roomDistance === 0){
                roomDistance = 1;
            }
            
            if(roomDistance === false){
                console.log('source was not in range somehow');
                return false;
            }

            let savedMap = generateHeatMap(endPos, roomDistance, 0);
            let tempMap = saveMap(savedMap[0]);

            roomData.generationMap = {};
            roomData.generationMap[tempMap[0]] = [tempMap[1], tempMap[2], savedMap[1]];

            savedMap = generateEmptyMap(endPos, roomDistance);
            tempMap = saveMap(savedMap);

            roomData.generationMap2 = {};
            roomData.generationMap2[tempMap[0]] = [tempMap[1], tempMap[2], savedMap[1]];

            updatePaths(roomN, true);
        }
        else if(roomData.mapData != undefined){
            let tempData = [];
            let tempKey = Object.keys(roomData.generationMap2)[0];
            tempData.push(tempKey);
            tempData.push(roomData.generationMap2[tempKey][0]);
            tempData.push(roomData.generationMap2[tempKey][1]);
            let emptyMap = getMap(tempData);
            tempData = [];
            tempKey = Object.keys(roomData.generationMap)[0];
            tempData.push(tempKey);
            tempData.push(roomData.generationMap[tempKey][0]);
            tempData.push(roomData.generationMap[tempKey][1]);
            let sectionMap = getMap(tempData);
            let pathsData = roomData.mapData;
            endPos = roomData.generationMap[tempKey][2];
            endPos.push(roomN);

            if(calSourcePath(pathsData, sectionMap, endPos, Game.rooms[roomN].energyCapacityAvailable, maxEnergy, emptyMap) !== false){
                let sourcePaths = [];
                let counting = 0;

                for(let path in pathsData){
                    sourcePaths.push([]);

                    for(let step of pathsData[path].path){
                        sourcePaths[counting].push(rvDir(step));
                    }

                    sourcePaths[counting].reverse();
                    counting = counting + 1;
                }

                updatePaths(roomN, false);

                for(let path in roomData.paths){
                    for(let flag of path.split('-')){
                        if(avalibleFlags.includes(flag) != true){
                            avalibleFlags.push(flag);
                        }
                    }
                }

                spaceData.shift();

                for(let space in spaceData){
                    spaceData[space].push(null);
                    spaceData[space].push(0);
                }

                let pathData = createFlags(sourcePaths);
                roomData.paths = pathData[0];

                roomData.sources[source[0]] = {
                    spaces: spaceData,
                    type: -1,
                    path: pathData[1][0],
                    map: {}
                }
                sourceData.spaces = [sourceData.spaces[0]];
                roomData.upDateMap = true;

                let sourceCount = 0;
                for(let path in pathsData){
                    roomData.sources[path].path = pathData[1][sourceCount];

                    sourceCount = sourceCount + 1;
                }

                delete Game.flags['Control'].memory.rooms[roomN].generationMap;
                delete Game.flags['Control'].memory.rooms[roomN].generationMap2;
                delete Game.flags['Control'].memory.rooms[roomN].mapData
            }

            roomData.tempData = pathsData;

            function rvDir(dir){
                switch(dir){
                    case 1:
                        return 5;
                    case 2:
                        return 6;
                    case 3:
                        return 7;
                    case 4:
                        return 8;
                    case 5:
                        return 1;
                    case 6:
                        return 2;
                    case 7:
                        return 3;
                    case 8:
                        return 4;
                }
            }

            function sortObjectByDistance(obj) {
                // 1. Convert object to [key, value] pairs
                // 2. Sort by the 'distance' property (descending: b - a)
                // 3. Rebuild the object from the sorted pairs
                return Object.entries(obj)
                    .sort(([, a], [, b]) => b.distance - a.distance)
                    .reduce((acc, [key, value]) => {
                        acc[key] = value;
                        return acc;
                    }, {});
            }

            function getStartingPos(start){
                minerSpaces = [];
                posSpaces = [];
                let checkPos = [1,3,5,7,2,4,6,8];

                for(let dir of checkPos){
                    const newCords = getOfset([start[0], start[1]], dir);
                    if(parseInt(sectionMap[newCords[0]][newCords[1]]) < 0){
                        minerSpaces.push(newCords);
                    }
                }

                for(let space of minerSpaces){
                    for(let dir of checkPos){
                        const newCords = getOfset([space[0], space[1]], dir);
                        if(parseInt(sectionMap[newCords[0]][newCords[1]]) < 0){
                            if(alreadyAdded(newCords, minerSpaces) === false){
                                const pos = alreadyAdded(newCords, posSpaces)
                                if(pos === false){
                                    posSpaces.push([newCords[0], newCords[1], parseInt(sectionMap[newCords[0]][newCords[1]]), 1]);
                                }
                                else{
                                    posSpaces[pos][3] = posSpaces[pos][3] + 1;
                                }
                            }
                        }
                    }
                }

                return sortData(posSpaces);

                function alreadyAdded(cords, array){
                    for(let space in array){
                        if(array[space][0] == cords[0]){
                            if(array[space][1] == cords[1]){
                                return space;
                            }
                        }
                    }

                    return false;
                }

                function sortData(array) {
                    return array.sort((a, b) => {
                        // Compare 3rd element (index 2)
                        if (b[2] !== a[2]) {
                            return b[2] - a[2];
                        }
                        // If tied, compare 4th element (index 3)
                        return b[3] - a[3];
                    });
                }
            }
        }
        else{
            let tempData = [];
            let tempKey = Object.keys(roomData.generationMap2)[0];
            tempData.push(tempKey);
            tempData.push(roomData.generationMap2[tempKey][0]);
            tempData.push(roomData.generationMap2[tempKey][1]);
            let emptyMap = getMap(tempData);
            tempData = [];
            tempKey = Object.keys(roomData.generationMap)[0];
            tempData.push(tempKey);
            tempData.push(roomData.generationMap[tempKey][0]);
            tempData.push(roomData.generationMap[tempKey][1]);
            let sectionMap = getMap(tempData);
            let pathsData = {};
            endPos = roomData.generationMap[tempKey][2];
            endPos.push(roomN);

            for(let sourceIn in roomData.sources){
                if(roomData.sources[sourceIn].type == -1){//change this

                    let thisRoom = false;

                    for(let room in Game.flags['Control'].memory.maps){
                        if(Game.flags['Control'].memory.maps[room].sources[sourceIn] != undefined){
                            thisRoom = room;
                        }
                    }

                    if(thisRoom == false){
                        console.log('source somehow got removed from maps');
                        return false;
                    }

                    const thisDiff = roomDiffrence(roomN, thisRoom);
                    let thisPos = [endPos[0] - roomData.center[0], endPos[1] - roomData.center[1]];
                    thisPos = [thisPos[0] + (thisDiff[0] * 49), thisPos[1] + (thisDiff[1] * 49)];
                    thisPos[0] = thisPos[0] + Game.flags['Control'].memory.maps[thisRoom].sources[sourceIn].spaces[0][0];
                    thisPos[1] = thisPos[1] + Game.flags['Control'].memory.maps[thisRoom].sources[sourceIn].spaces[0][1];

                    pathsData[sourceIn] = {
                        path: [],
                        working: [],
                        closest: null,
                        closestMap: [],
                        energy: 10,
                        distance: Game.flags['Control'].memory.maps[thisRoom].sources[sourceIn].paths[roomN] + 2,
                        position: thisPos,
                        spaces: getStartingPos(thisPos)
                    }
                }
            }

            const thisDiff = roomDiffrence(roomN, source[1]);
            let thisPos = [endPos[0] - roomData.center[0], endPos[1] - roomData.center[1]];
            thisPos = [thisPos[0] + (thisDiff[0] * 49), thisPos[1] + (thisDiff[1] * 49)];
            thisPos[0] = thisPos[0] + spaceData[0][0];
            thisPos[1] = thisPos[1] + spaceData[0][1];
            spaceData.shift();

            pathsData[source[0]] = {
                path: [],
                working: [],
                closest: null,
                closestMap: [],
                energy: 10,
                distance: Game.flags['Control'].memory.maps[source[1]].sources[source[0]].paths[roomN] + 2,
                position: thisPos,
                spaces: getStartingPos(thisPos)
            }

            pathsData = sortObjectByDistance(pathsData);
            roomData.tempData = pathsData;

            if(calSourcePath(pathsData, sectionMap, endPos, Game.rooms[roomN].energyCapacityAvailable, maxEnergy, emptyMap) !== false){
                let sourcePaths = [];
                let counting = 0;

                for(let path in pathsData){
                    sourcePaths.push([]);

                    for(let step of pathsData[path].path){
                        sourcePaths[counting].push(rvDir(step));
                    }

                    sourcePaths[counting].reverse();
                    counting = counting + 1;
                }

                updatePaths(roomN, false);

                for(let path in roomData.paths){
                    for(let flag of path.split('-')){
                        if(avalibleFlags.includes(flag) != true){
                            avalibleFlags.push(flag);
                        }
                    }
                }

                spaceData.shift();

                for(let space in spaceData){
                    spaceData[space].push(null);
                    spaceData[space].push(0);
                }

                let pathData = createFlags(sourcePaths);
                roomData.paths = pathData[0];

                roomData.sources[source[0]] = {
                    spaces: spaceData,
                    type: -1,
                    path: pathData[1][0],
                    map: {}
                }
                sourceData.spaces = [sourceData.spaces[0]];
                roomData.upDateMap = true;

                let sourceCount = 0;
                for(let path in pathsData){
                    roomData.sources[path].path = pathData[1][sourceCount];

                    sourceCount = sourceCount + 1;
                }

                delete Game.flags['Control'].memory.rooms[roomN].generationMap;
                delete Game.flags['Control'].memory.rooms[roomN].generationMap2;
            }

            roomData.tempData = pathsData;

            function rvDir(dir){
                switch(dir){
                    case 1:
                        return 5;
                    case 2:
                        return 6;
                    case 3:
                        return 7;
                    case 4:
                        return 8;
                    case 5:
                        return 1;
                    case 6:
                        return 2;
                    case 7:
                        return 3;
                    case 8:
                        return 4;
                }
            }

            function sortObjectByDistance(obj) {
                // 1. Convert object to [key, value] pairs
                // 2. Sort by the 'distance' property (descending: b - a)
                // 3. Rebuild the object from the sorted pairs
                return Object.entries(obj)
                    .sort(([, a], [, b]) => b.distance - a.distance)
                    .reduce((acc, [key, value]) => {
                        acc[key] = value;
                        return acc;
                    }, {});
            }

            function getStartingPos(start){
                minerSpaces = [];
                posSpaces = [];
                let checkPos = [1,3,5,7,2,4,6,8];

                for(let dir of checkPos){
                    const newCords = getOfset([start[0], start[1]], dir);
                    if(parseInt(sectionMap[newCords[0]][newCords[1]]) < 0){
                        minerSpaces.push(newCords);
                    }
                }

                for(let space of minerSpaces){
                    for(let dir of checkPos){
                        const newCords = getOfset([space[0], space[1]], dir);
                        if(parseInt(sectionMap[newCords[0]][newCords[1]]) < 0){
                            if(alreadyAdded(newCords, minerSpaces) === false){
                                const pos = alreadyAdded(newCords, posSpaces)
                                if(pos === false){
                                    posSpaces.push([newCords[0], newCords[1], parseInt(sectionMap[newCords[0]][newCords[1]]), 1]);
                                }
                                else{
                                    posSpaces[pos][3] = posSpaces[pos][3] + 1;
                                }
                            }
                        }
                    }
                }

                return sortData(posSpaces);

                function alreadyAdded(cords, array){
                    for(let space in array){
                        if(array[space][0] == cords[0]){
                            if(array[space][1] == cords[1]){
                                return space;
                            }
                        }
                    }

                    return false;
                }

                function sortData(array) {
                    return array.sort((a, b) => {
                        // Compare 3rd element (index 2)
                        if (b[2] !== a[2]) {
                            return b[2] - a[2];
                        }
                        // If tied, compare 4th element (index 3)
                        return b[3] - a[3];
                    });
                }
            }
        }
    }

    function getOfset(cords, dir) {
        const offsets = {
            1: [0, -1],  // TOP
            2: [1, -1],  // TOP_RIGHT
            3: [1, 0],   // RIGHT
            4: [1, 1],   // BOTTOM_RIGHT
            5: [0, 1],   // BOTTOM
            6: [-1, 1],  // BOTTOM_LEFT
            7: [-1, 0],  // LEFT
            8: [-1, -1]  // TOP_LEFT
        };

        const offset = offsets[dir];

        return [cords[0] + offset[0], cords[1] + offset[1]];
    }

    function roomDiffrence(roomName1, roomName2) {

        if(roomName1 == roomName2){
            return [0,0];
        }

        const match1 = roomName1.match(/^([WE])(\d+)([NS])(\d+)$/);
        const match2 = roomName2.match(/^([WE])(\d+)([NS])(\d+)$/);

        match1[2] = parseInt(match1[2]);
        match1[4] = parseInt(match1[4]);
        match2[2] = parseInt(match2[2]);
        match2[4] = parseInt(match2[4]);

        let xDiff = 0;
        let yDiff = 0;

        if(match1[1] == match2[1]){
            if(match1[1] == 'W'){
                xDiff = match1[2] - match2[2];
            }
            else{
                xDiff = -(match1[2] - match2[2]);
            }
        }
        else{
            if(match1[1] == 'W'){
                xDiff = match1[2] + match2[2] + 1;
            }
            else{
                xDiff = -(match1[2] + match2[2] + 1);
            }
        }

        if(match1[3] == match2[3]){
            if(match1[3] == 'N'){
                yDiff = match1[4] - match2[4];
            }
            else{
                yDiff = -(match1[4] - match2[4]);
            }
        }
        else{
            if(match1[3] == 'N'){
                yDiff = match1[4] + match2[4] + 1;
            }
            else{
                yDiff = -(match1[4] + match2[4] + 1);
            }
        }

        return [xDiff, yDiff];
    }

    function getRoomDistance(){
        let roomDistance = 0;
        while(roomDistance < 10){
            const roomList = getRoomsInRange(roomN, roomDistance);
            if(roomList.includes(source[1]) == true){
                return roomDistance;
            }
            roomDistance = roomDistance + 1;
        }

        return false;
    }

    function firstSource(){
        let heatMap = generateHeatMap(startPos, endPos, 20);
        let counting = 0;
        let path = [];

        while(counting < 500){

            let lowestDir = bestValueArround(heatMap[0], heatMap[2]);

            if(lowestDir[0] == true){
                path.splice(path.length - 1);
                spaceData.shift();

                for(let space in spaceData){
                    spaceData[space].push(null);
                    spaceData[space].push(0);
                }

                endPos = [endPos.x, endPos.y];
                let pathData = createFlags([path]);
                roomData.paths = pathData[0];

                roomData.sources[source[0]] = {
                    spaces: spaceData,
                    type: -1,
                    path: pathData[1][0]
                }

                sourceData.spaces = [sourceData.spaces[0]];
                roomData.upDateMap = true;
                return;
            }

            heatMap[2] = lowestDir[0];
            path.push(lowestDir[1]);
            counting = counting + 1;
        }

        console.log('did not find path for first source');
        return false;
    }

    function createFlags(paths){
        let firstFlag = createOrMoveFlag(new RoomPosition(roomData.center[0], roomData.center[1], roomN));
        let sourcePath = new Array(paths.length).fill(firstFlag);
        let flagPaths = {};
        let madeFlags = [];//x,y,roomName,flagNumber
        madeFlags.push([roomData.center[0], roomData.center[1], roomN, firstFlag]);

        for(let path in paths){
            let samePath = new Array(paths.length).fill(true);
            let currentPos = [roomData.center[0], roomData.center[1], roomN];
            let currentFlagPath = [];
            let currentFlag = firstFlag;

            for(let step in paths[path]){
                let stepData = moveInDirection(currentPos, paths[path][step]);

                if(sameDirection(samePath, paths[path][step], step) == false){
                    let alreadyAdded = findPosIndex(currentPos, madeFlags);

                    if(alreadyAdded == null){
                        let newFlag = createOrMoveFlag(new RoomPosition(currentPos[0], currentPos[1], currentPos[2]));
                        sourcePath[path] = sourcePath[path] + '-' + newFlag;
                        flagPaths[currentFlag + '-' + newFlag] = currentFlagPath;
                        madeFlags.push([currentPos[0], currentPos[1], currentPos[2], newFlag]);
                        currentFlagPath = [];
                        currentFlag = newFlag;
                    }
                    else{
                        currentFlagPath = [];
                        currentFlag = madeFlags[alreadyAdded][3];
                        sourcePath[path] = sourcePath[path] + '-' + currentFlag;
                    }
                }

                if(stepData[1] == true){
                    currentFlagPath.push([paths[path][step], [null, null]])//direction, creep/creep
                }
                else{
                    currentFlagPath.push([paths[path][step], null])//direction, creep
                }

                currentPos = stepData[0];

                if(step == paths[path].length - 1){
                    let newFlag = createOrMoveFlag(new RoomPosition(currentPos[0], currentPos[1], currentPos[2]));
                    sourcePath[path] = sourcePath[path] + '-' + newFlag;
                    flagPaths[currentFlag + '-' + newFlag] = currentFlagPath;
                    madeFlags.push([currentPos[0], currentPos[1], currentPos[2], newFlag]);
                    let tempMap = getRoomMap(currentPos[2]);
                    tempMap[currentPos[0]][currentPos[1]] = 23;
                    setRoomMap(currentPos[2], tempMap);
                }
            }
        }

        return [flagPaths, sourcePath];

        function sameDirection(samePath, direction, step){
            let change = false;

            for(let same in samePath){
                if(samePath[same] == true){
                    if(paths[same][step] != direction){
                        change = true;
                        samePath[same] = false;
                    }
                }
            }

            if(change == true){
                return false;
            }
        }

        function findPosIndex(targetPos, posArray) {
            const [tx, ty, tRoom] = targetPos;
            
            const index = posArray.findIndex(([x, y, roomName]) => 
                x === tx && y === ty && roomName === tRoom
            );

            // If findIndex returns -1, the element wasn't found
            return index !== -1 ? index : null;
        }
    }

    function moveInDirection([x, y, roomName], direction) {
        const offsets = {
            1: [0, -1],  // TOP
            2: [1, -1],  // TOP_RIGHT
            3: [1, 0],   // RIGHT
            4: [1, 1],   // BOTTOM_RIGHT
            5: [0, 1],   // BOTTOM
            6: [-1, 1],  // BOTTOM_LEFT
            7: [-1, 0],  // LEFT
            8: [-1, -1]  // TOP_LEFT
        };

        const [dx, dy] = offsets[direction];
        let newX = x + dx;
        let newY = y + dy;
        let newRoom = roomName;
        let changedRoom = false;

        // Check boundaries and calculate room offset
        let roomDir = 0;

        if (newX < 1)  { newX = 49; roomDir = 7; changedRoom = true; }
        else if (newX > 48) { newX = 0;  roomDir = 3;  changedRoom = true; }
        else if (newY < 1)  { newY = 49; roomDir = 1; changedRoom = true; }
        else if (newY > 48) { newY = 0;  roomDir = 5;  changedRoom = true; }

        if (changedRoom) {
            newRoom = Game.map.describeExits(newRoom)[roomDir];
        }

        return [[newX, newY, newRoom], changedRoom];
    }

    function createOrMoveFlag(position){

        if(avalibleFlags.length > 0){
            Game.flags[avalibleFlags[0]].setPosition(position);
            return avalibleFlags.splice(0,1);
        }
        else{
            let tempFlag = getLowestFlag();
            position.createFlag(getLowestFlag());
            return tempFlag;
        }
    }

    function getLowestFlag(){
        for(let x = 0; x < 10000; x++){
            if(Game.flags[x] == undefined){
                return x.toString();
            }
        }
    }
}



module.exports.updatePaths = function(roomN, add){
    updatePaths(roomN, add);
}



function updatePaths(roomN, add){
    let loadedRooms = {};
    let loadedTerrain = {};

    for(let path in Game.flags['Control'].memory.rooms[roomN].paths){
        let pathData = Game.flags['Control'].memory.rooms[roomN].paths[path];
        let startPos = path.split('-')[0];
        startPos = [Game.flags[startPos].pos.x, Game.flags[startPos].pos.y, Game.flags[startPos].pos.roomName];

        for(let step in pathData){
            let stepData = moveInDirection(startPos, pathData[step][0]);

            if(stepData[1] == true){
                //this is room edges
            }
            else{
                if(loadedRooms[stepData[0][2]] == undefined){
                    loadedRooms[stepData[0][2]] = getRoomMap(stepData[0][2]);
                }

                if(add == true){
                    if(loadedRooms[stepData[0][2]][stepData[0][0]][stepData[0][1]] != '8'){
                        if(loadedRooms[stepData[0][2]][stepData[0][0]][stepData[0][1]] != '23'){
                            loadedRooms[stepData[0][2]][stepData[0][0]][stepData[0][1]] = '7';
                        }
                    }
                }
                else{
                    if(loadedRooms[stepData[0][2]][stepData[0][0]][stepData[0][1]] == '7'){
                        if(isSwamp(stepData[0]) == true){
                            loadedRooms[stepData[0][2]][stepData[0][0]][stepData[0][1]] = '5';
                        }
                        else{
                            loadedRooms[stepData[0][2]][stepData[0][0]][stepData[0][1]] = '4';
                        }
                    }
                    else if(loadedRooms[stepData[0][2]][stepData[0][0]][stepData[0][1]] == '23'){
                        if(isSwamp(stepData[0]) == true){
                            loadedRooms[stepData[0][2]][stepData[0][0]][stepData[0][1]] = '5';
                        }
                        else{
                            loadedRooms[stepData[0][2]][stepData[0][0]][stepData[0][1]] = '4';
                        }
                    }
                }
            }

            startPos = stepData[0];
        }
    }

    for(let room in loadedRooms){
        setRoomMap(room, loadedRooms[room]);
    }

    delete Game.flags['Control'].memory.rooms[roomN].upDateMap;

    function isSwamp(step){

        if(Game.rooms[step[2]] == undefined){
            return false;
        }

        if(loadedTerrain[step[2]] == undefined){
            loadedTerrain[step[2]] = new Room.Terrain(step[2]);
        }

        const terrainType = loadedTerrain[step[2]].get(step[0], step[1]);

        if(terrainType === TERRAIN_MASK_SWAMP){
            return true;
        }

        return false;
    }

    function moveInDirection([x, y, roomName], direction) {
        const offsets = {
            1: [0, -1],  // TOP
            2: [1, -1],  // TOP_RIGHT
            3: [1, 0],   // RIGHT
            4: [1, 1],   // BOTTOM_RIGHT
            5: [0, 1],   // BOTTOM
            6: [-1, 1],  // BOTTOM_LEFT
            7: [-1, 0],  // LEFT
            8: [-1, -1]  // TOP_LEFT
        };

        const [dx, dy] = offsets[direction];
        let newX = x + dx;
        let newY = y + dy;
        let newRoom = roomName;
        let changedRoom = false;

        // Check boundaries and calculate room offset
        let roomDir = 0;

        if (newX < 1)  { newX = 49; roomDir = 7; changedRoom = true; }
        else if (newX > 48) { newX = 0;  roomDir = 3;  changedRoom = true; }
        else if (newY < 1)  { newY = 49; roomDir = 1; changedRoom = true; }
        else if (newY > 48) { newY = 0;  roomDir = 5;  changedRoom = true; }

        if (changedRoom) {
            newRoom = Game.map.describeExits(newRoom)[roomDir];
        }

        return [[newX, newY, newRoom], changedRoom];
    }
}



function generateEmptyMap(startPos, endPos){
    let map = [];

    if(endPos.roomName == undefined){
        if(endPos == 0){
            map = getRoomMap(startPos.roomName);
            startPos = [startPos.x, startPos.y];
        }
        else{
            let mapPath = roomsPathArea(startPos.roomName, endPos);
            let sPos = [];
            const fillerArray = create2DArray(50, 50);
            for (let x = 0; x < mapPath.length; x++) {
                for (let y = 0; y < mapPath[0].length; y++) {
                    if(mapPath[x][y] == startPos.roomName){
                        sPos.push(x,y);
                    }
                    
                    if(mapPath[x][y].length != 0){
                        if(map.length == 0){
                            map = getRoomMap(mapPath[x][y])
                        }
                        else{
                            if(Game.flags['Control'].memory.maps[mapPath[x][y]] != undefined){
                                map = addArrayAtPosition(map, getRoomMap(mapPath[x][y]), x*49, y*49);
                            }
                            else{
                                map = addArrayAtPosition(map, fillerArray, x*49, y*49);
                            }
                        }
                    }
                    else{
                        map = addArrayAtPosition(map, fillerArray, x*49, y*49);
                    }
                }
            }
            
            startPos = [startPos.x + (sPos[1] * 49), startPos.y + (sPos[0] * 49)];
            endPos = 0;
        }
    }
    else if(startPos.roomName != endPos.roomName){
        let mapPath = roomsPath(startPos.roomName, endPos.roomName);
        let sPos = [];
        let gPos = [];
        const fillerArray = create2DArray(50, 50);
        for (let x = 0; x < mapPath.length; x++) {
            for (let y = 0; y < mapPath[0].length; y++) {
                if(mapPath[x][y] == startPos.roomName){
                    sPos.push(x,y);
                }
                else if(mapPath[x][y] == endPos.roomName){
                    gPos.push(x,y);
                }
                
                if(mapPath[x][y].length != 0){
                    if(map.length == 0){
                        map = getRoomMap(mapPath[x][y])
                    }
                    else{
                        if(Game.flags['Control'].memory.maps[mapPath[x][y]] != undefined){
                            map = addArrayAtPosition(map, getRoomMap(mapPath[x][y]), x*49, y*49);
                        }
                        else{
                            map = addArrayAtPosition(map, fillerArray, x*49, y*49);
                        }
                    }
                }
                else{
                    map = addArrayAtPosition(map, fillerArray, x*49, y*49);
                }
            }
        }
        
        startPos = [startPos.x + (sPos[1] * 49), startPos.y + (sPos[0] * 49)];
        endPos = [endPos.x + (gPos[1] * 49), endPos.y + (gPos[0] * 49)];
    }
    else{
        map = getRoomMap(startPos.roomName);
        startPos = [startPos.x, startPos.y];
        endPos = [endPos.x, endPos.y];
    }

    return map;

    function roomsPathArea(roomName1, range) {
        let roomsMap = Array.from({ length: (range * 2) + 1 }, () => Array((range * 2) + 1).fill([]));
        let workingRooms = [];
        let nextRooms = [];

        nextRooms.push([range,range,roomName1]);
        roomsMap[range][range] = roomName1;
        
        for (let x = 0; x < range; x++) {
            workingRooms = [];
            workingRooms = JSON.parse(JSON.stringify(nextRooms));
            nextRooms = [];
            for(let work of workingRooms){
                let tempNew = getNeighbors(work[2]);
                for(let newIn in tempNew) {
                    const tempDir = getOfset(work, newIn);

                    if(roomsMap[tempDir[0]] != undefined){
                        if(roomsMap[tempDir[1]][tempDir[0]] != undefined){
                            if(roomsMap[tempDir[1]][tempDir[0]].length == 0){
                                roomsMap[tempDir[1]][tempDir[0]] = tempNew[newIn];
                            }
                        }
                    }
                    
                    nextRooms.push([tempDir[0],tempDir[1],tempNew[newIn]]);
                }
            }
        }
        
        roomsMap = trim2DArray(roomsMap);
        
        return roomsMap;

        // Helper function to find neighboring rooms
        function getNeighbors(roomName) {
            const exits = Game.map.describeExits(roomName);
            return exits;
        }

        function trim2DArray(array) {
            // Find the first and last rows that contain any non-empty elements
            let minRow = array.length;
            let maxRow = -1;
            let minCol = Infinity;
            let maxCol = -1;
        
            for (let row = 0; row < array.length; row++) {
                for (let col = 0; col < array[row].length; col++) {
                    if (array[row][col].length !== 0) {
                        minRow = Math.min(minRow, row);
                        maxRow = Math.max(maxRow, row);
                        minCol = Math.min(minCol, col);
                        maxCol = Math.max(maxCol, col);
                    }
                }
            }
        
            // If no non-empty elements are found, return an empty array
            if (maxRow === -1) return [];
        
            // Create the trimmed 2D array
            const trimmedArray = [];
            for (let row = minRow; row <= maxRow; row++) {
                const newRow = array[row].slice(minCol, maxCol + 1);
                trimmedArray.push(newRow);
            }
        
            return trimmedArray;
        }
    }

    function getOfset(cords, dir) {
        const offsets = {
            1: [0, -1],  // TOP
            2: [1, -1],  // TOP_RIGHT
            3: [1, 0],   // RIGHT
            4: [1, 1],   // BOTTOM_RIGHT
            5: [0, 1],   // BOTTOM
            6: [-1, 1],  // BOTTOM_LEFT
            7: [-1, 0],  // LEFT
            8: [-1, -1]  // TOP_LEFT
        };

        const offset = offsets[dir];

        return [cords[0] + offset[0], cords[1] + offset[1]];
    }

    function create2DArray(rows, cols) {
        let array = [];
        for (let i = 0; i < rows; i++) {
            array[i] = [];
            for (let j = 0; j < cols; j++) {
                array[i][j] = 1;
            }
        }
        return array;
    }

    function addArrayAtPosition(targetArray, arrayToAdd, x, y) {
        // Create a deep copy of the targetArray to avoid mutating the original
        let resultArray = targetArray.map(inner => inner.slice());

        // Determine the dimensions of the arrays
        let targetRows = targetArray.length;
        let targetCols = targetRows > 0 ? targetArray[0].length : 0;
        let addRows = arrayToAdd.length;
        let addCols = addRows > 0 ? arrayToAdd[0].length : 0;

        // Calculate the dimensions of the result array
        let resultRows = Math.max(targetRows, y + addRows);
        let resultCols = Math.max(targetCols, x + addCols);

        // Initialize the result array if it's larger than the original
        for (let i = 0; i < resultRows; i++) {
            if (!resultArray[i]) {
                resultArray[i] = new Array(resultCols).fill(null);
            } else if (resultArray[i].length < resultCols) {
                resultArray[i] = resultArray[i].concat(new Array(resultCols - resultArray[i].length).fill(null));
            }
        }

        // Add arrayToAdd to the resultArray at the specified (x, y) position
        for (let i = 0; i < addRows; i++) {
            for (let j = 0; j < addCols; j++) {
                if (y + i >= 0 && y + i < resultRows && x + j >= 0 && x + j < resultCols) {
                    resultArray[y + i][x + j] = arrayToAdd[i][j];
                }
            }
        }

        return resultArray;
    }
}



function generateHeatMap(startPos, endPos, delay) {
    let activePos = [];
    let pathDistance = 0;
    let checkPos = [1,3,5,7,2,4,6,8];
    let delayValues = [27,1,9,0,1,0,27,27,1,9,0,1,0,27,27];
    let map = [];
    let endFound = false;

    if(endPos.roomName == undefined){
        if(endPos == 0){
            map = getRoomMap(startPos.roomName);
            startPos = [startPos.x, startPos.y];
        }
        else{
            let mapPath = roomsPathArea(startPos.roomName, endPos);
            let sPos = [];
            const fillerArray = create2DArray(50, 50);
            for (let x = 0; x < mapPath.length; x++) {
                for (let y = 0; y < mapPath[0].length; y++) {
                    if(mapPath[x][y] == startPos.roomName){
                        sPos.push(x,y);
                    }
                    
                    if(mapPath[x][y].length != 0){
                        if(map.length == 0){
                            map = getRoomMap(mapPath[x][y])
                        }
                        else{
                            if(Game.flags['Control'].memory.maps[mapPath[x][y]] != undefined){
                                map = addArrayAtPosition(map, getRoomMap(mapPath[x][y]), x*49, y*49);
                            }
                            else{
                                map = addArrayAtPosition(map, fillerArray, x*49, y*49);
                            }
                        }
                    }
                    else{
                        map = addArrayAtPosition(map, fillerArray, x*49, y*49);
                    }
                }
            }
            
            startPos = [startPos.x + (sPos[1] * 49), startPos.y + (sPos[0] * 49)];
            endPos = 0;
        }
    }
    else if(startPos.roomName != endPos.roomName){
        let mapPath = roomsPath(startPos.roomName, endPos.roomName);
        let sPos = [];
        let gPos = [];
        const fillerArray = create2DArray(50, 50);
        for (let x = 0; x < mapPath.length; x++) {
            for (let y = 0; y < mapPath[0].length; y++) {
                if(mapPath[x][y] == startPos.roomName){
                    sPos.push(x,y);
                }
                else if(mapPath[x][y] == endPos.roomName){
                    gPos.push(x,y);
                }
                
                if(mapPath[x][y].length != 0){
                    if(map.length == 0){
                        map = getRoomMap(mapPath[x][y])
                    }
                    else{
                        if(Game.flags['Control'].memory.maps[mapPath[x][y]] != undefined){
                            map = addArrayAtPosition(map, getRoomMap(mapPath[x][y]), x*49, y*49);
                        }
                        else{
                            map = addArrayAtPosition(map, fillerArray, x*49, y*49);
                        }
                    }
                }
                else{
                    map = addArrayAtPosition(map, fillerArray, x*49, y*49);
                }
            }
        }
        
        startPos = [startPos.x + (sPos[1] * 49), startPos.y + (sPos[0] * 49)];
        endPos = [endPos.x + (gPos[1] * 49), endPos.y + (gPos[0] * 49)];
    }
    else{
        map = getRoomMap(startPos.roomName);
        startPos = [startPos.x, startPos.y];
        endPos = [endPos.x, endPos.y];
    }

    activePos.push([startPos[0], startPos[1], 0]) // x, y, delay
    activePos.push(null);

    while(pathDistance < 10000){
        let currentCheck = activePos.shift();

        if(currentCheck == null){
            currentCheck = activePos.shift();

            if(currentCheck == undefined){
                map[startPos[0]][startPos[1]] = 0;
                if(endFound == true){
                    return [map, startPos, endPos];
                }
                else if(endPos == 0){
                    return [map, startPos, endPos];
                }
                console.log('did not find goal in path 3');
                return false;
            }

            if(endFound == true){
                delay = delay - 1;
                if(delay < 0){
                    return [map, startPos, endPos];
                }
            }

            pathDistance = pathDistance + 1;
            activePos.push(null);
        }

        if(currentCheck[2] < 1){

            for(let dir of checkPos){
                let newCords = getOfset([currentCheck[0], currentCheck[1]], dir);

                if(map[newCords[0]] != undefined){
                    const delay = getDelay(map[newCords[0]][newCords[1]], newCords);

                    if(delay != null){
                        activePos.push([newCords[0], newCords[1], delay]);
                        map[newCords[0]][newCords[1]] = -pathDistance - delay;
                    }

                    if(newCords[0] == endPos[0] && newCords[1] == endPos[1]){
                        endFound = true;
                        map[startPos[0]][startPos[1]] = 0;
                    }
                }
            }
        }
        else{
            currentCheck[2] = currentCheck[2] - 1;
            activePos.push(currentCheck);
        }
    }

    console.log('did not find goal in path 4');
    return false;

    function getDelay(type, newCords){
        switch(type){
            case '3':
                return delayValues[0];
            case '4':
                return delayValues[1];
            case '5':
                return delayValues[2];
            case '6':
                return delayValues[3];
            case '7':
                return delayValues[4];
            case '8':
                return delayValues[5];
            case '13':
                return delayValues[6];
            case '23':
                return delayValues[7];
            case '29':
                return delayValues[8];
            case '30':
                return delayValues[9];
            case '31':
                return delayValues[10];
            case '32':
                return delayValues[11];
            case '33':
                return delayValues[12];
            case '38':
                return delayValues[13];
            case '48':
                return delayValues[14];
            default:
                return null;
        }
    }

    function getOfset(cords, dir) {
        const offsets = {
            1: [0, -1],  // TOP
            2: [1, -1],  // TOP_RIGHT
            3: [1, 0],   // RIGHT
            4: [1, 1],   // BOTTOM_RIGHT
            5: [0, 1],   // BOTTOM
            6: [-1, 1],  // BOTTOM_LEFT
            7: [-1, 0],  // LEFT
            8: [-1, -1]  // TOP_LEFT
        };

        const offset = offsets[dir];

        return [cords[0] + offset[0], cords[1] + offset[1]];
    }

    function create2DArray(rows, cols) {
        let array = [];
        for (let i = 0; i < rows; i++) {
            array[i] = [];
            for (let j = 0; j < cols; j++) {
                array[i][j] = 1;
            }
        }
        return array;
    }

    function addArrayAtPosition(targetArray, arrayToAdd, x, y) {
        // Create a deep copy of the targetArray to avoid mutating the original
        let resultArray = targetArray.map(inner => inner.slice());

        // Determine the dimensions of the arrays
        let targetRows = targetArray.length;
        let targetCols = targetRows > 0 ? targetArray[0].length : 0;
        let addRows = arrayToAdd.length;
        let addCols = addRows > 0 ? arrayToAdd[0].length : 0;

        // Calculate the dimensions of the result array
        let resultRows = Math.max(targetRows, y + addRows);
        let resultCols = Math.max(targetCols, x + addCols);

        // Initialize the result array if it's larger than the original
        for (let i = 0; i < resultRows; i++) {
            if (!resultArray[i]) {
                resultArray[i] = new Array(resultCols).fill(null);
            } else if (resultArray[i].length < resultCols) {
                resultArray[i] = resultArray[i].concat(new Array(resultCols - resultArray[i].length).fill(null));
            }
        }

        // Add arrayToAdd to the resultArray at the specified (x, y) position
        for (let i = 0; i < addRows; i++) {
            for (let j = 0; j < addCols; j++) {
                if (y + i >= 0 && y + i < resultRows && x + j >= 0 && x + j < resultCols) {
                    resultArray[y + i][x + j] = arrayToAdd[i][j];
                }
            }
        }

        return resultArray;
    }

    function roomsPathArea(roomName1, range) {
        let roomsMap = Array.from({ length: (range * 2) + 1 }, () => Array((range * 2) + 1).fill([]));
        let workingRooms = [];
        let nextRooms = [];

        nextRooms.push([range,range,roomName1]);
        roomsMap[range][range] = roomName1;
        
        for (let x = 0; x < range; x++) {
            workingRooms = [];
            workingRooms = JSON.parse(JSON.stringify(nextRooms));
            nextRooms = [];
            for(let work of workingRooms){
                let tempNew = getNeighbors(work[2]);
                for(let newIn in tempNew) {
                    const tempDir = getOfset(work, newIn);

                    if(roomsMap[tempDir[0]] != undefined){
                        if(roomsMap[tempDir[1]][tempDir[0]] != undefined){
                            if(roomsMap[tempDir[1]][tempDir[0]].length == 0){
                                roomsMap[tempDir[1]][tempDir[0]] = tempNew[newIn];
                            }
                        }
                    }
                    
                    nextRooms.push([tempDir[0],tempDir[1],tempNew[newIn]]);
                }
            }
        }
        
        roomsMap = trim2DArray(roomsMap);
        
        return roomsMap;

        // Helper function to find neighboring rooms
        function getNeighbors(roomName) {
            const exits = Game.map.describeExits(roomName);
            return exits;
        }

        function trim2DArray(array) {
            // Find the first and last rows that contain any non-empty elements
            let minRow = array.length;
            let maxRow = -1;
            let minCol = Infinity;
            let maxCol = -1;
        
            for (let row = 0; row < array.length; row++) {
                for (let col = 0; col < array[row].length; col++) {
                    if (array[row][col].length !== 0) {
                        minRow = Math.min(minRow, row);
                        maxRow = Math.max(maxRow, row);
                        minCol = Math.min(minCol, col);
                        maxCol = Math.max(maxCol, col);
                    }
                }
            }
        
            // If no non-empty elements are found, return an empty array
            if (maxRow === -1) return [];
        
            // Create the trimmed 2D array
            const trimmedArray = [];
            for (let row = minRow; row <= maxRow; row++) {
                const newRow = array[row].slice(minCol, maxCol + 1);
                trimmedArray.push(newRow);
            }
        
            return trimmedArray;
        }
    }

    function roomsPath(roomName1, roomName2) {
        const roomsMap = Array.from({ length: 11 }, () => Array(11).fill([]));
        let workingRooms = [];
        let nextRooms = [];
        let desPos = [];
        nextRooms.push([5,5,roomName1]);
        roomsMap[5][5] = [roomName1, [], true];
        for (let x = 0; x < 10; x++) {
            workingRooms = [];
            workingRooms = JSON.parse(JSON.stringify(nextRooms));
            nextRooms = [];
            for(let work of workingRooms){
                let tempNew = getNeighbors(work[2]);
                for(let newIn in tempNew) {
                    const tempDir = getOfset(work, newIn);
                    if(roomsMap[tempDir[0]] != undefined){
                        const roomMResult = roomsMap[tempDir[0]][tempDir[1]];
                        if(roomMResult != undefined){
                            if(roomMResult.length == 0){
                                nextRooms.push([tempDir[0],tempDir[1],tempNew[newIn]]);
                                roomsMap[tempDir[0]][tempDir[1]] = [tempNew[newIn], [], false];
                                roomsMap[tempDir[0]][tempDir[1]][1].push(newIn);
                                if(tempNew[newIn] == roomName2){
                                    x = 100;
                                    desPos.push([tempDir[0],tempDir[1]]);
                                }
                            }
                            else{
                                if(roomMResult[2] == false){
                                    roomsMap[tempDir[0]][tempDir[1]][1].push(newIn);
                                }
                            }
                        }
                    }
                }
            }
            for(let next of nextRooms){
                roomsMap[next[0]][next[1]][2] = true;
            }
        }

        let GeneratedRoomMap = Array.from({ length: 11 }, () => Array(11).fill([]));
        GeneratedRoomMap[desPos[0][1]][desPos[0][0]] = roomName2;
        for(let x = 0; x < 125; x++){
            let tempNew = desPos.shift(0,1);
            if(tempNew == undefined){
                x = 1000;
            }
            else{
                for(let dir of roomsMap[tempNew[0]][tempNew[1]][1]){
                    const tempDir = getOfset(tempNew, reverseDir(dir));
                    const tempData = roomsMap[tempDir[0]][tempDir[1]];

                    GeneratedRoomMap[tempDir[1]][tempDir[0]] = tempData[0];
                    desPos.push(tempDir)
                }
            }
        }

        GeneratedRoomMap = trim2DArray(GeneratedRoomMap);

        return GeneratedRoomMap;

        // Helper function to find neighboring rooms
        function getNeighbors(roomName) {
            const exits = Game.map.describeExits(roomName);
            return exits;
        }

        function reverseDir(dir){
            switch(dir){
                case '1':
                    return 5;
                case '3':
                    return 7;
                case '5':
                    return 1;
                case '7':
                    return 3;
            }
        }

        function trim2DArray(array) {
            // Find the first and last rows that contain any non-empty elements
            let minRow = array.length;
            let maxRow = -1;
            let minCol = Infinity;
            let maxCol = -1;
        
            for (let row = 0; row < array.length; row++) {
                for (let col = 0; col < array[row].length; col++) {
                    if (array[row][col].length !== 0) {
                        minRow = Math.min(minRow, row);
                        maxRow = Math.max(maxRow, row);
                        minCol = Math.min(minCol, col);
                        maxCol = Math.max(maxCol, col);
                    }
                }
            }
        
            // If no non-empty elements are found, return an empty array
            if (maxRow === -1) return [];
        
            // Create the trimmed 2D array
            const trimmedArray = [];
            for (let row = minRow; row <= maxRow; row++) {
                const newRow = array[row].slice(minCol, maxCol + 1);
                trimmedArray.push(newRow);
            }
        
            return trimmedArray;
        }
    }
}



module.exports.getSinglePath = function(heatMap, start){
    return getSinglePath(heatMap, start);
}



function getSinglePath(heatMap, start){
    let counting = 0;
    let path = [];

    while(counting < 500){

        let tempValues = bestValueArround(heatMap, start);

        if(tempValues[0] == true){
            path.push(tempValues[1]);
            return path;
        }
        else{
            start = tempValues[0];
            path.push(tempValues[1]);
        }

        counting = counting + 1;
    }

    return false;
}



function bestValueArround(heatMap, pos){
    let checkPos = [1,3,5,7,2,4,6,8];
    let bestValue = -10000;
    let bestInfo = false;

    for(let dir of checkPos){
        let tempPos = getOfset(pos, dir);
        let tempValue = parseInt(heatMap[tempPos[0]][tempPos[1]]);

        if(tempValue < 1){

            if(tempValue > bestValue){

                if(tempValue == 0){
                    return [true, dir];
                }

                bestValue = tempValue;
                bestInfo = [tempPos, dir];
            }
        }
    }

    return bestInfo;

    function getOfset(cords, dir) {
        const offsets = {
            1: [0, -1],  // TOP
            2: [1, -1],  // TOP_RIGHT
            3: [1, 0],   // RIGHT
            4: [1, 1],   // BOTTOM_RIGHT
            5: [0, 1],   // BOTTOM
            6: [-1, 1],  // BOTTOM_LEFT
            7: [-1, 0],  // LEFT
            8: [-1, -1]  // TOP_LEFT
        };

        const offset = offsets[dir];

        return [cords[0] + offset[0], cords[1] + offset[1]];
    }
}



module.exports.getRoomsInRange = function(startRoom, range){
    return getRoomsInRange(startRoom, range);
}



function getRoomsInRange(startRoom, range){
    let currentRange = 0;
    let addedRooms = [];
    let myStatus = Game.map.getRoomStatus(startRoom).status
    let testRooms = [];
    testRooms.push(startRoom);

    while(currentRange < range){
        let tempAdd = [];

        for(let pRoom of testRooms){
            let tempRooms = Game.map.describeExits(pRoom);

            for(let posRoom in tempRooms){
                if(myStatus == Game.map.getRoomStatus(tempRooms[posRoom]).status){
                    if(alreadyAdded(tempRooms[posRoom]) == false){
                        addedRooms.push(tempRooms[posRoom]);
                        tempAdd.push(tempRooms[posRoom]);
                    }
                }
            }
        }

        testRooms = tempAdd;
        currentRange = currentRange + 1;
    }

    if(addedRooms.length == 0){
        addedRooms.push(startRoom);
        return addedRooms;
    }

    return addedRooms;

    function alreadyAdded(testRoom){
        
        if(testRoom == startRoom){
            return true;
        }

        for(let addedRoom of addedRooms){
            if(addedRoom == testRoom){
                return true;
            }
        }

        return false;
    }
}



module.exports.displayPaths = function(roomN){

    for(let path in Game.flags['Control'].memory.rooms[roomN].paths){
        let pathData = Game.flags['Control'].memory.rooms[roomN].paths[path];
        let startPos = path.split('-')[0];
        startPos = [Game.flags[startPos].pos.x, Game.flags[startPos].pos.y, Game.flags[startPos].pos.roomName];

        for(let step in pathData){
            let stepData = moveInDirection(startPos, pathData[step][0]);

            if(stepData[1] == true){
                for(let x = 0; x < 2; x++){
                    let dispayed = pathData[step][1][x];

                    if(dispayed == null){
                        if(step < pathData.length - 1){
                            dispayed = getArrow(pathData[parseInt(step, 10) + 1][0]);
                        }
                    }

                    if(x == 0){
                        let tempStep = moveOneSpace(startPos[0], startPos[1], pathData[step][0]);
                        tempStep.push(startPos[2]);
                        displayNumberAtPos(tempStep, dispayed);
                    }
                    else{
                        displayNumberAtPos(stepData[0], dispayed);
                    }
                }
            }
            else{
                let dispayed = pathData[step][1];

                if(dispayed == null){
                    if(step < pathData.length - 1){
                        dispayed = getArrow(pathData[parseInt(step, 10) + 1][0]);
                    }
                    else{
                        dispayed = '';
                    }
                }
                displayNumberAtPos(stepData[0], dispayed);
            }

            startPos = stepData[0];
        }
    }

    function moveOneSpace(x, y, direction) {
        // Define the offsets for each direction
        const offsets = {
            1: { dx: 0, dy: -1 }, // TOP
            2: { dx: 1, dy: -1 }, // TOP_RIGHT
            3: { dx: 1, dy: 0 },  // RIGHT
            4: { dx: 1, dy: 1 },  // BOTTOM_RIGHT
            5: { dx: 0, dy: 1 },  // BOTTOM
            6: { dx: -1, dy: 1 }, // BOTTOM_LEFT
            7: { dx: -1, dy: 0 }, // LEFT
            8: { dx: -1, dy: -1 } // TOP_LEFT
        };

        // Get the offset for the given direction
        const offset = offsets[direction];

        // Calculate the new x and y
        const newX = x + offset.dx;
        const newY = y + offset.dy;

        return [newX, newY];
    }

    function displayNumberAtPos([x, y, roomName], value) {
        // Instantiate the visual object for the specific room
        const visual = new RoomVisual(roomName);

        visual.text(value, x, y + 0.15, {
            color: '#ffffff', // White
            font: 0.5,        // Size relative to the tile
            opacity: 0.8,     // Slight transparency
            align: 'center'
        });
    }

    function getArrow(direction) {
        const arrows = {
            1: "↑", // TOP
            2: "↗", // TOP_RIGHT
            3: "→", // RIGHT
            4: "↘", // BOTTOM_RIGHT
            5: "↓", // BOTTOM
            6: "↙", // BOTTOM_LEFT
            7: "←", // LEFT
            8: "↖"  // TOP_LEFT
        };
        return arrows[direction] || "•"; // Return dot if direction is invalid/0
    }

    function moveInDirection([x, y, roomName], direction) {
        const offsets = {
            1: [0, -1],  // TOP
            2: [1, -1],  // TOP_RIGHT
            3: [1, 0],   // RIGHT
            4: [1, 1],   // BOTTOM_RIGHT
            5: [0, 1],   // BOTTOM
            6: [-1, 1],  // BOTTOM_LEFT
            7: [-1, 0],  // LEFT
            8: [-1, -1]  // TOP_LEFT
        };

        const [dx, dy] = offsets[direction];
        let newX = x + dx;
        let newY = y + dy;
        let newRoom = roomName;
        let changedRoom = false;

        // Check boundaries and calculate room offset
        let roomDir = 0;

        if (newX < 1)  { newX = 49; roomDir = 7; changedRoom = true; }
        else if (newX > 48) { newX = 0;  roomDir = 3;  changedRoom = true; }
        else if (newY < 1)  { newY = 49; roomDir = 1; changedRoom = true; }
        else if (newY > 48) { newY = 0;  roomDir = 5;  changedRoom = true; }

        if (changedRoom) {
            newRoom = Game.map.describeExits(newRoom)[roomDir];
        }

        return [[newX, newY, newRoom], changedRoom];
    }
}



module.exports.lowestSourceInRange = function(roomN, range){
    let roomList = getRoomsInRange(roomN, range);
    roomList.push(roomN);
    let closestNumber = 1000;
    let closestSource = false;

    for(let room of roomList){
        if(Game.flags['Control'].memory.maps[room] != undefined){
            for(let sourceIn in Game.flags['Control'].memory.maps[room].sources){
                if(Game.flags['Control'].memory.maps[room].sources[sourceIn].paths != undefined){
                    if(Game.flags['Control'].memory.maps[room].sources[sourceIn].spaces.length > 1){
                        let sourceDist = Game.flags['Control'].memory.maps[room].sources[sourceIn].paths[roomN];

                        if(sourceDist != undefined){
                            if(sourceDist < closestNumber){
                                closestNumber = sourceDist;
                                closestSource = [sourceIn, room];
                            }
                        }
                    }
                }
            }
        }
    }

    return closestSource;
}



module.exports.visualizeTerrainArray = function(roomName, terrainArray, cords) {
    return visualizeTerrainArray(roomName, terrainArray, cords);
}



function visualizeTerrainArray(roomName, terrainArray, cords) {

    let multipleRooms = false;
    if(terrainArray.length > 50){
        multipleRooms = true;
    }
    else if(terrainArray[0].length > 50){
        multipleRooms = true
    }

    if(multipleRooms == true){
        let roomMap = Array.from({ length: (Math.ceil(terrainArray[0].length / 50)) }, () => Array((Math.ceil(terrainArray.length / 50))).fill([]));
        let startingCords = [Math.floor(cords[1] / 50), Math.floor(cords[0] / 50)];
        roomMap[startingCords[0]][startingCords[1]] = roomName;

        for(let x = 0; x < roomMap.length; x ++){
            for(let y = 0; y < roomMap[0].length; y ++){
                let xOff = x - startingCords[0];
                let yOff = y - startingCords[1];
                let tempRoom = getRoomNameFromOffset(roomName, [yOff, xOff]);

                if(Game.rooms[tempRoom] != undefined){
                    const visual = new RoomVisual(tempRoom);
                    xOff = y * 49;
                    yOff = x * 49;
                    for (let dx = 0; dx < 50; dx++) {
                        for (let dy = 0; dy < 50; dy++) {
                            const terrainType = terrainArray[dx + xOff][dy + yOff];
                            visual.text(terrainType, dx, dy, { 
                                font: 0.5, 
                                color: (terrainType == 1 || terrainType == 2) ? 'red' : 'green' 
                            });
                        }
                    }
                }
            }
        }
    }
    else{
        const visual = new RoomVisual(roomName);
        for (let x = 0; x < terrainArray.length; x++) {
            for (let y = 0; y < terrainArray[x].length; y++) {
                const terrainType = terrainArray[x][y];
                visual.text(terrainType, x, y, { 
                    font: 0.5, 
                    color: (terrainType == 1 || terrainType == 2) ? 'red' : 'green' 
                });
            }
        }
    }

    function getRoomNameFromOffset(roomName, [dx, dy]) {
        const match = roomName.match(/^([WE])(\d+)([NS])(\d+)$/);

        match[2] = parseInt(match[2]);
        match[4] = parseInt(match[4]);

        if(match[1] == 'E'){
            match[2] = match[2] + dx;

            if(match[2] < 0){
                match[1] = 'W';
                match[2] = Math.abs(match[2]) - 1;
            }
        }
        else{
            match[2] = match[2] - dx;

            if(match[2] < 0){
                match[1] = 'E';
                match[2] = Math.abs(match[2]) - 1;
            }
        }

        if(match[3] == 'S'){
            match[4] = match[4] + dy;

            if(match[4] < 0){
                match[3] = 'N';
                match[4] = Math.abs(match[4]) - 1;
            }
        }
        else{
            match[4] = match[4] - dy;

            if(match[4] < 0){
                match[3] = 'S';
                match[4] = Math.abs(match[4]) - 1;
            }
        }

        return `${match[1]}${match[2]}${match[3]}${match[4]}`;
    }
}