// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract SupplyChain {
    
    enum ProductStatus {
        Created,
        Farming,
        Harvested,
        InTransit,
        AtWarehouse,
        AtRetailer,
        Sold
    }

    enum UserRole {
        PRODUCER,
        INTERMEDIARY,
        RETAILER,
        END_USER
    }

    enum Certification {
        None,
        VietGAP,
        GlobalGAP,
        Organic,
        ISO22000,
        HACCP
    }

    struct Product {
        uint256 productId;
        string productName;
        string seedType;
        string imageHash;
        string farmingLog;
        string harvestDate;
        address producerAddress;
        ProductStatus status;
        int256 temperature;
        int256 humidity;
        string currentLocation;
        uint256 createdAt;
        uint256 updatedAt;
    }

    struct JourneyStep {
        uint256 productId;
        ProductStatus status;
        string location;
        string description;
        uint256 timestamp;
        address operator;
    }

    mapping(address => Participant) public participants;
    address[] public participantList;
    
    struct Participant {
        string name;
        string location;
        string phone;
        UserRole role;
        bool isActive;
    }

    mapping(uint256 => Product) public products;
    uint256 public nextProductId = 1;

    mapping(uint256 => mapping(uint256 => JourneyStep)) public journeyMap;
    mapping(uint256 => uint256) public journeyLengths;

    // Quality Certification System
    struct QualityCertification {
        uint256 productId;
        Certification certification;
        string certificationName;
        string testResults;
        bool passed;
        string inspector;
        string inspectionDate;
        uint256 timestamp;
        address inspectorAddress;
    }

    mapping(uint256 => QualityCertification[]) public qualityRecords;
    mapping(uint256 => uint256) public qualityRecordCounts;

    event ParticipantRegistered(address indexed participant, string name, UserRole role);
    event ProductCreated(uint256 indexed productId, string productName, address producer);
    event ProductStatusUpdated(uint256 indexed productId, ProductStatus status, string location);
    event ProductFarmingLogUpdated(uint256 indexed productId, string farmingLog);
    event ProductHarvested(uint256 indexed productId, string harvestDate);
    event ProductJourneyAdded(uint256 indexed productId, ProductStatus status, string description);
    event QualityCertificationAdded(uint256 indexed productId, Certification certification, bool passed, string inspector);

    modifier onlyProducer() {
        require(participants[msg.sender].role == UserRole.PRODUCER, "Not PRODUCER");
        require(participants[msg.sender].isActive, "Not active");
        _;
    }

    modifier onlyIntermediary() {
        require(participants[msg.sender].role == UserRole.INTERMEDIARY, "Not INTERMEDIARY");
        require(participants[msg.sender].isActive, "Not active");
        _;
    }

    modifier onlyRetailer() {
        require(participants[msg.sender].role == UserRole.RETAILER, "Not RETAILER");
        require(participants[msg.sender].isActive, "Not active");
        _;
    }

    modifier productExists(uint256 id) {
        require(id > 0 && id < nextProductId, "Not exist");
        _;
    }

    function registerParticipant(
        address _addr,
        string memory _name,
        string memory _loc,
        string memory _phone,
        UserRole _role,
        bool _active
    ) public {
        require(_addr != address(0));
        
        if (bytes(participants[_addr].name).length == 0) {
            participantList.push(_addr);
        }
        
        participants[_addr] = Participant(_name, _loc, _phone, _role, _active);
        emit ParticipantRegistered(_addr, _name, _role);
    }

    function getAllParticipants() public view returns (Participant[] memory) {
        Participant[] memory result = new Participant[](participantList.length);
        for (uint i = 0; i < participantList.length; i++) {
            result[i] = participants[participantList[i]];
        }
        return result;
    }

    function createProduct(
        string memory _name,
        string memory _seed,
        string memory _imgHash,
        string memory _log
    ) public onlyProducer returns (uint256) {
        uint256 id = nextProductId;
        nextProductId++;

        products[id] = Product(
            id, _name, _seed, _imgHash, _log, "",
            msg.sender, ProductStatus.Created, 0, 0,
            participants[msg.sender].location,
            block.timestamp, block.timestamp
        );

        _addJourney(id, ProductStatus.Created, participants[msg.sender].location, "Created by farmer");
        emit ProductCreated(id, _name, msg.sender);
        
        return id;
    }

    function updateFarmingLog(uint256 _id, string memory _log) public onlyProducer productExists(_id) {
        Product storage p = products[_id];
        require(p.producerAddress == msg.sender, "Not owner");
        
        p.farmingLog = _log;
        p.updatedAt = block.timestamp;
        
        if (p.status == ProductStatus.Created) {
            p.status = ProductStatus.Farming;
            _addJourney(_id, ProductStatus.Farming, p.currentLocation, "Cultivation started");
            emit ProductStatusUpdated(_id, ProductStatus.Farming, p.currentLocation);
        }
        
        emit ProductFarmingLogUpdated(_id, _log);
    }

    function confirmHarvest(uint256 _id, string memory _date) public onlyProducer productExists(_id) {
        Product storage p = products[_id];
        require(p.producerAddress == msg.sender, "Not owner");
        
        p.harvestDate = _date;
        p.status = ProductStatus.Harvested;
        p.updatedAt = block.timestamp;
        
        _addJourney(_id, ProductStatus.Harvested, p.currentLocation, "Harvested");
        
        emit ProductHarvested(_id, _date);
        emit ProductStatusUpdated(_id, ProductStatus.Harvested, p.currentLocation);
    }

    function updateProductStatus(
        uint256 _id,
        ProductStatus _status,
        string memory _loc,
        int256 _temp,
        int256 _humid
    ) public onlyIntermediary productExists(_id) {
        Product storage p = products[_id];
        
        require(_status == ProductStatus.InTransit || _status == ProductStatus.AtWarehouse, "Invalid status");
        require(p.status == ProductStatus.Harvested || p.status == ProductStatus.AtWarehouse || p.status == ProductStatus.InTransit, "Cannot update");

        p.status = _status;
        p.currentLocation = _loc;
        p.temperature = _temp;
        p.humidity = _humid;
        p.updatedAt = block.timestamp;

        string memory desc = _status == ProductStatus.InTransit ? "In transit" : "At warehouse";
        _addJourney(_id, _status, _loc, desc);
        
        emit ProductStatusUpdated(_id, _status, _loc);
    }

    function updateStorageConditions(uint256 _id, int256 _temp, int256 _humid) public onlyIntermediary productExists(_id) {
        Product storage p = products[_id];
        p.temperature = _temp;
        p.humidity = _humid;
        p.updatedAt = block.timestamp;
    }

    function confirmReceivedAtRetailer(uint256 _id, string memory _loc) public onlyRetailer productExists(_id) {
        Product storage p = products[_id];
        require(p.status == ProductStatus.InTransit || p.status == ProductStatus.AtWarehouse, "Not available");

        p.status = ProductStatus.AtRetailer;
        p.currentLocation = _loc;
        p.updatedAt = block.timestamp;

        _addJourney(_id, ProductStatus.AtRetailer, _loc, "At retailer");
        emit ProductStatusUpdated(_id, ProductStatus.AtRetailer, _loc);
    }

    function confirmSold(uint256 _id) public onlyRetailer productExists(_id) {
        Product storage p = products[_id];
        require(p.status == ProductStatus.AtRetailer, "Not at retailer");

        p.status = ProductStatus.Sold;
        p.updatedAt = block.timestamp;

        _addJourney(_id, ProductStatus.Sold, p.currentLocation, "Sold");
        emit ProductStatusUpdated(_id, ProductStatus.Sold, p.currentLocation);
    }

    function getProductDetails(uint256 _id) public view productExists(_id) returns (Product memory) {
        return products[_id];
    }

    function getJourneyCount(uint256 _id) public view productExists(_id) returns (uint256) {
        return journeyLengths[_id];
    }

    function getJourneyStep(uint256 _id, uint256 _idx) public view productExists(_id) returns (JourneyStep memory) {
        return journeyMap[_id][_idx];
    }

    function getAllProducts() public view returns (Product[] memory) {
        Product[] memory result = new Product[](nextProductId - 1);
        for (uint i = 1; i < nextProductId; i++) {
            result[i - 1] = products[i];
        }
        return result;
    }

    // ========== QUALITY CERTIFICATION FUNCTIONS ==========

    function addQualityCertification(
        uint256 _id,
        Certification _certification,
        string memory _testResults,
        bool _passed,
        string memory _inspector,
        string memory _inspectionDate
    ) public onlyIntermediary productExists(_id) {
        Product storage p = products[_id];

        string memory certName = _getCertificationName(_certification);

        qualityRecords[_id][qualityRecordCounts[_id]] = QualityCertification(
            _id,
            _certification,
            certName,
            _testResults,
            _passed,
            _inspector,
            _inspectionDate,
            block.timestamp,
            msg.sender
        );
        qualityRecordCounts[_id]++;

        _addJourney(_id, p.status, p.currentLocation, string(abi.encodePacked("Quality certified: ", certName)));
        emit QualityCertificationAdded(_id, _certification, _passed, _inspector);
    }

    function getQualityCertificationCount(uint256 _id) public view productExists(_id) returns (uint256) {
        return qualityRecordCounts[_id];
    }

    function getQualityCertification(uint256 _id, uint256 _index) public view productExists(_id) returns (QualityCertification memory) {
        require(_index < qualityRecordCounts[_id], "Index out of bounds");
        return qualityRecords[_id][_index];
    }

    function getLatestQualityCertification(uint256 _id) public view productExists(_id) returns (QualityCertification memory, bool) {
        if (qualityRecordCounts[_id] == 0) {
            return (QualityCertification(0, Certification.None, "", "", false, "", "", 0, address(0)), false);
        }
        return (qualityRecords[_id][qualityRecordCounts[_id] - 1], true);
    }

    function _getCertificationName(Certification _cert) internal pure returns (string memory) {
        if (_cert == Certification.VietGAP) return "VietGAP";
        if (_cert == Certification.GlobalGAP) return "GlobalGAP";
        if (_cert == Certification.Organic) return "Organic";
        if (_cert == Certification.ISO22000) return "ISO 22000";
        if (_cert == Certification.HACCP) return "HACCP";
        return "None";
    }

    function _addJourney(uint256 _id, ProductStatus _st, string memory _loc, string memory _desc) internal {
        uint256 idx = journeyLengths[_id];
        journeyMap[_id][idx] = JourneyStep(_id, _st, _loc, _desc, block.timestamp, msg.sender);
        journeyLengths[_id] = idx + 1;
        
        emit ProductJourneyAdded(_id, _st, _desc);
    }
}
