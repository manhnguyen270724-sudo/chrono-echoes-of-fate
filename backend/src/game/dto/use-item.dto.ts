import { IsNotEmpty, IsString } from 'class-validator';

export class UseItemDto {
  @IsString()
  @IsNotEmpty({ message: 'Tên vật phẩm không được để trống.' })
  itemName: string;
}
