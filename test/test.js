const { time, loadFixture, } = require("@nomicfoundation/hardhat-network-helpers");
console.log(time);
console.log(loadFixture);
console.log(time.days);
const { anyValue } = require("@nomicfoundation/hardhat-chai-matchers/withArgs");
console.log(anyValue);
const { expect } = require("chai");
const { ethers } = require("hardhat");

console.log(expect);
describe("MyTest", function () {
    async function runEveryTime() {
        const ONE_YEARS_IN_SECONDS = 365 * 24 * 60 * 60;
        const ONE_GEWI = 1000000000;
        const lockedAmount = ONE_GEWI;
        const unlockedTime = (await time.latest()) + ONE_YEARS_IN_SECONDS;
        console.log(ONE_YEARS_IN_SECONDS, ONE_GEWI);
        console.log(unlockedTime);
        // Get Accounts
        const [owner, otherAccount] = await ethers.getSigners();
        // const [owner,act1,act2,act3] = await ethers.getSigners();
        console.log(owner)
        console.log(otherAccount);
        const MyTest = await ethers.getContractFactory("MyTest");
        const myTest = await MyTest.deploy(unlockedTime, { value: lockedAmount });
        console.log(myTest, unlockedTime, lockedAmount, owner, otherAccount);
        return { myTest, unlockedTime, lockedAmount, owner, otherAccount };
    }
    describe("Deployement", function () {
        // Checking unlocked time
        it("Should check unlock time", async function () {
            const { myTest, unlockedTime } = await loadFixture(runEveryTime);
            // console.log(unlockedTime);
            // console.log(myTest);
            const ab = expect(await myTest.unlockedTime()).to.equal(unlockedTime);
            console.log(ab);
        });
        // Checking Owner
        it("Should set the right owner", async function () {
            const { myTest, owner } = await loadFixture(runEveryTime);
            expect(await myTest.owner()).to.equal(owner.address);
        });
        // Checking The Balance
        it("Should receive and store the fund to MyTest", async function () {
            const { myTest, lockedAmount } = await loadFixture(runEveryTime);

            const contractAddress = await myTest.getAddress();
            const contractBal = await ethers.provider.getBalance(contractAddress);

            expect(contractBal).to.equal(lockedAmount);
        });
        // Condition Check
        it("Should fail if the unlock is not in the future", async function () {
            const latestTime = await time.latest();
            // console.log(latestTime / 60 / 60 / 60 / 24);
            const MyTest = await ethers.getContractFactory("MyTest");
            await expect(MyTest.deploy(latestTime, { value: 1 })).to.be.revertedWith("Unlocked time should be in future");
        });
    });
    describe("Withdrawls",function(){
        describe("Validations",function(){
            // Time Check for withdraw
            it("Should revert with the right if called to soon", async function(){
                const {myTest} = await loadFixture(runEveryTime);
                await expect(myTest.withdraw()).to.be.revertedWith("Wait till the time period completed");
            });
            it("Should revert the message for right owner", async function(){
                const {myTest,unlockedTime,otherAccount} = await loadFixture(runEveryTime);
                // const newtime = await time.increaseTo(unlockedTime);
                // console.log(newTime);
                await time.increaseTo(unlockedTime);
                await expect(myTest.connect(otherAccount).withdraw()).to.be.revertedWith("Your are not an owner");
            });
            it("Should not fail if the unlockTime has arrived and the owner calls it", async function(){
                const {myTest,unlockedTime} = await loadFixture(runEveryTime);
                await time.increaseTo(unlockedTime);
                await expect(myTest.withdraw()).not.to.be.reverted;
            });
        });
    });
    // Now lets check for events
    describe("EVENTS",function(){
        // SUBMIT EVENTS
        it("Should emit the event on withdrawls",async function() {
            const {myTest,unlockedTime,lockedAmount} = await loadFixture(
                runEveryTime
            );
            await time.increaseTo(unlockedTime);
            await expect(myTest.withdraw())
            .to.emit(myTest,"Widthdrawl")
            .withArgs(lockedAmount,anyValue);
        });
    });
    // Transfer
    describe("Transfer",function(){
        it("Should transfer the fund to the owner",async function() {
           const {myTest,unlockedTime,lockedAmount,owner} = await loadFixture(runEveryTime);
           await time.increaseTo(unlockedTime);
           await expect(myTest.withdraw()).to.changeEtherBalances([owner,myTest],[lockedAmount,-lockedAmount])
        });
    });
    runEveryTime();
});