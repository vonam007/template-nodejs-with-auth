export const DateToString = (date) => {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    return `${day}/${month}/${year}`;
};
export const ReplaceVariable = (htmlContent, dynamicData) => {
    for (let key in dynamicData) {
        const regex = new RegExp('{{' + key + '}}', 'g');
        htmlContent = htmlContent.replace(regex, dynamicData[key]);
    }
    return htmlContent;
}

export const generatePIN = (PinLength) => {
    // Khai báo một biến để lưu trữ mã PIN
    let pin = '';

    // Tạo một vòng lặp để tạo ra 6 chữ số ngẫu nhiên
    for (let i = 0; i < PinLength; i++) {
        // Sử dụng hàm ngẫu nhiên Math.random() để chọn một chữ số từ 0 đến 9
        // Lấy phần nguyên của kết quả nhân với 10 để đảm bảo rằng nó là một số nguyên từ 0 đến 9
        const digit = Math.floor(Math.random() * 10);

        // Thêm chữ số này vào mã PIN
        pin += digit;
    }

    // Trả về mã PIN đã tạo
    return pin;
}