const express = require("express");
const mongoose = require("mongoose");
const Wallet = require("../models/wallet");
const Transaction = require("../models/transaction");

const router = express.Router();

router.post("/transfer", async (req, res) => {
  const { fromUserId, toUserId, amount, idempotencyKey } = req.body;

  if (
    !fromUserId ||
    !toUserId ||
    !idempotencyKey ||
    typeof amount !== "number" ||
    amount <= 0
  ) {
    return res.status(400).json({ message: "Invalid transfer details" });
  }

  if (fromUserId === toUserId) {
    return res
      .status(400)
      .json({ message: "Cannot transfer to the same wallet" });
  }

  // Idempotency check: prevent duplicate transfers on retries
  const existingTx = await Transaction.findOne({ idempotencyKey });
  if (existingTx) {
    return res.status(200).json({
      message: "Transfer already processed",
      transaction: existingTx,
    });
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // 1. Deduct from sender atomically (only if balance >= amount)
    const sender = await Wallet.findOneAndUpdate(
      { userId: fromUserId, balance: { $gte: amount } },
      { $inc: { balance: -amount } },
      { new: true, session },
    );

    if (!sender) {
      throw new Error("Sender wallet not found or insufficient balance");
    }

    // 2. Credit receiver
    const receiver = await Wallet.findOneAndUpdate(
      { userId: toUserId },
      { $inc: { balance: amount } },
      { new: true, session },
    );

    if (!receiver) {
      throw new Error("Receiver wallet not found");
    }

    // 3. Record transaction with idempotencyKey
    const [tx] = await Transaction.create(
      [{ idempotencyKey, fromUserId, toUserId, amount, status: "SUCCESS" }],
      { session },
    );

    await session.commitTransaction();
    session.endSession();

    return res.status(200).json({
      message: "Transfer successful",
      transaction: tx,
      senderBalance: sender.balance,
      receiverBalance: receiver.balance,
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    return res.status(400).json({ message: error.message });
  }
});

module.exports = router;
